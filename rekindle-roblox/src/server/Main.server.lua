-- Rekindle server: pairs players into couples, runs every station, and keeps
-- track of the "spark" each couple earns.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TextService = game:GetService("TextService")
local TweenService = game:GetService("TweenService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local WorldBuilder = require(script.Parent:WaitForChild("WorldBuilder"))

local refs = WorldBuilder.build()

---------------------------------------------------------------- Remotes
local remotesFolder = Instance.new("Folder")
remotesFolder.Name = "RekindleRemotes"
local function remote(name: string): RemoteEvent
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = remotesFolder
	return r
end
local Open = remote("Open") -- S->C (kind, data)
local Close = remote("Close") -- S->C (kind)
local Submit = remote("Submit") -- C->S (kind, payload)
local Toast = remote("Toast") -- S->C (text)
local Card = remote("Card") -- S->C (title, text)
local Spark = remote("Spark") -- S->C (earned, total, label?)
local PartnerChanged = remote("Partner") -- S->C (partnerName?)
remotesFolder.Parent = ReplicatedStorage

---------------------------------------------------------------- Couples
type Couple = {
	members: { Player },
	sparks: { [string]: boolean },
	qIndex: number,
	lastAdvance: number,
	lovemap: { question: string?, answers: { [Player]: { self: string, guess: string } } },
	sharedBy: { [string]: { [Player]: boolean } },
	dreams: { [Player]: string },
	vows: { [Player]: string },
	gazeToken: number,
}

local coupleOf: { [Player]: Couple } = {}

local function newCouple(): Couple
	return {
		members = {},
		sparks = {},
		qIndex = 0,
		lastAdvance = 0,
		lovemap = { question = nil, answers = {} },
		sharedBy = {},
		dreams = {},
		vows = {},
		gazeToken = 0,
	}
end

local function partnerOf(player: Player): Player?
	local c = coupleOf[player]
	if not c then
		return nil
	end
	for _, m in c.members do
		if m ~= player then
			return m
		end
	end
	return nil
end

local function toCouple(c: Couple, remoteEvent: RemoteEvent, ...)
	for _, m in c.members do
		remoteEvent:FireClient(m, ...)
	end
end

local function sparkCount(c: Couple): number
	local n = 0
	for _ in c.sparks do
		n += 1
	end
	return n
end

local finale -- forward declaration

local function award(c: Couple, key: string)
	if c.sparks[key] then
		return
	end
	c.sparks[key] = true
	local n = sparkCount(c)
	toCouple(c, Spark, n, #Config.SPARK_ORDER, Config.SPARKS[key])
	if n == #Config.SPARK_ORDER then
		finale(c)
	end
end

local function announcePartners(c: Couple)
	for _, m in c.members do
		local p = partnerOf(m)
		PartnerChanged:FireClient(m, if p then p.DisplayName else nil)
		Spark:FireClient(m, sparkCount(c), #Config.SPARK_ORDER, nil)
	end
end

local function joinCouple(player: Player)
	-- Pair with whoever is waiting alone; otherwise wait for a partner.
	for _, c in coupleOf do
		if #c.members == 1 and c.members[1] ~= player then
			table.insert(c.members, player)
			coupleOf[player] = c
			announcePartners(c)
			toCouple(c, Toast, "You found each other. Walk the path together, hand in hand.")
			return
		end
	end
	local c = newCouple()
	c.members = { player }
	coupleOf[player] = c
	announcePartners(c)
end

local function leaveCouple(player: Player)
	local c = coupleOf[player]
	coupleOf[player] = nil
	if not c then
		return
	end
	local idx = table.find(c.members, player)
	if idx then
		table.remove(c.members, idx)
	end
	c.lovemap.answers[player] = nil
	c.dreams[player] = nil
	c.vows[player] = nil
	for _, set in c.sharedBy do
		set[player] = nil
	end
	c.gazeToken += 1
	if #c.members > 0 then
		announcePartners(c)
		toCouple(c, Toast, "Your partner left. They can rejoin and pick up right where you were.")
	end
end

local function everyoneIn(c: Couple, set: { [Player]: any }): boolean
	for _, m in c.members do
		if set[m] == nil then
			return false
		end
	end
	return true
end

Players.PlayerAdded:Connect(joinCouple)
Players.PlayerRemoving:Connect(leaveCouple)
for _, p in Players:GetPlayers() do
	joinCouple(p)
end

---------------------------------------------------------------- Text helpers
local function clean(text: any): string?
	if typeof(text) ~= "string" then
		return nil
	end
	text = string.gsub(text, "^%s+", "")
	text = string.gsub(text, "%s+$", "")
	if #text == 0 then
		return nil
	end
	if utf8.len(text) == nil then
		return nil
	end
	if #text > Config.MAX_TEXT then
		text = string.sub(text, 1, Config.MAX_TEXT)
		-- avoid chopping a multi-byte character in half
		while #text > 0 and utf8.len(text) == nil do
			text = string.sub(text, 1, #text - 1)
		end
	end
	return text
end

-- All player-written text is filtered before anyone else can see it (required by Roblox).
local function filter(from: Player, text: string): string?
	local ok, result = pcall(function()
		return TextService:FilterStringAsync(text, from.UserId, Enum.TextFilterContext.PublicChat)
	end)
	if not ok or not result then
		return nil
	end
	local ok2, filtered = pcall(function()
		return result:GetNonChatStringForBroadcastAsync()
	end)
	if ok2 then
		return filtered
	end
	return nil
end

local function cleanAndFilter(player: Player, raw: any): string?
	local text = clean(raw)
	if not text then
		return nil
	end
	local filtered = filter(player, text)
	if not filtered then
		Toast:FireClient(player, "Couldn't send that right now - please try again in a moment.")
	end
	return filtered
end

---------------------------------------------------------------- World props spawned by players
local spawned: { [string]: { Instance } } = { lantern = {}, fruit = {}, star = {} }
local function track(kind: string, inst: Instance)
	local list = spawned[kind]
	table.insert(list, inst)
	if #list > 24 then
		local old = table.remove(list, 1)
		if old then
			old:Destroy()
		end
	end
end

local function glowingOrb(pos: Vector3, color: Color3, size: number): Part
	local p = Instance.new("Part")
	p.Shape = Enum.PartType.Ball
	p.Size = Vector3.new(size, size, size)
	p.Position = pos
	p.Anchored = true
	p.CanCollide = false
	p.Material = Enum.Material.Neon
	p.Color = color
	local light = Instance.new("PointLight")
	light.Color = color
	light.Range = 10
	light.Parent = p
	p.Parent = workspace:FindFirstChild("RekindleWorld") or workspace
	return p
end

local function caption(p: BasePart, text: string)
	local gui, label = WorldBuilder.billboard(p, text, 2.5, Color3.new(1, 1, 1), 35)
	gui.Size = UDim2.fromOffset(220, 70)
	label.Font = Enum.Font.Gotham
	label.TextWrapped = true
end

local rng = Random.new()

local function floatLantern(from: Player, text: string)
	local pond: BasePart = refs.pond
	local angle = rng:NextNumber(0, math.pi * 2)
	local r = rng:NextNumber(2, 8)
	local pos = pond.Position + Vector3.new(math.cos(angle) * r, 1, math.sin(angle) * r)
	local orb = glowingOrb(pos, WorldBuilder.COLORS.gold, 1.4)
	caption(orb, from.DisplayName .. ": " .. text)
	TweenService:Create(orb, TweenInfo.new(4, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true), {
		Position = pos + Vector3.new(0, 1.2, 0),
	}):Play()
	track("lantern", orb)
end

local function hangMemory(from: Player, text: string)
	local canopy: BasePart = refs.memoryCanopy
	local dir = rng:NextUnitVector()
	if dir.Y < -0.2 then
		dir = Vector3.new(dir.X, -dir.Y, dir.Z)
	end
	local pos = canopy.Position + dir * (canopy.Size.X / 2 + 0.6)
	local orb = glowingOrb(pos, WorldBuilder.COLORS.rose, 1.2)
	caption(orb, from.DisplayName .. ": " .. text)
	track("fruit", orb)
end

local function wishStar(text: string)
	local well: BasePart = refs.well
	local pos = well.Position + Vector3.new(rng:NextNumber(-6, 6), rng:NextNumber(12, 20), rng:NextNumber(-6, 6))
	local orb = glowingOrb(well.Position + Vector3.new(0, 3, 0), Color3.fromRGB(200, 220, 255), 1)
	caption(orb, text)
	TweenService:Create(orb, TweenInfo.new(5, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Position = pos }):Play()
	track("star", orb)
end

---------------------------------------------------------------- Finale
local function fireworks()
	local heartParts = refs.heart
	for _, p in heartParts do
		local burst = Instance.new("ParticleEmitter")
		burst.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		burst.Rate = 0
		burst.Speed = NumberRange.new(15, 30)
		burst.SpreadAngle = Vector2.new(180, 180)
		burst.Lifetime = NumberRange.new(1.5, 3)
		burst.LightEmission = 1
		burst.Color = ColorSequence.new(Color3.fromRGB(255, 120, 160), Color3.fromRGB(255, 220, 140))
		burst.Size = NumberSequence.new(0.6, 0)
		burst.Acceleration = Vector3.new(0, -8, 0)
		burst.Parent = p
		task.spawn(function()
			for _ = 1, 6 do
				burst:Emit(80)
				task.wait(0.8)
			end
			task.wait(4)
			burst:Destroy()
		end)
	end
end

finale = function(c: Couple)
	fireworks()
	local names = {}
	for _, m in c.members do
		table.insert(names, m.DisplayName)
	end
	toCouple(c, Open, "finale", {
		names = table.concat(names, " & "),
		vows = (function()
			local list = {}
			for p, v in c.vows do
				table.insert(list, { name = p.DisplayName, text = v })
			end
			return list
		end)(),
	})
end

---------------------------------------------------------------- Stations
local function questionPayload(c: Couple)
	local i = c.qIndex
	local first = c.members[(i % #c.members) + 1]
	return {
		index = i,
		total = #Config.QUESTIONS,
		set = math.ceil(i / 12),
		text = Config.QUESTIONS[i],
		first = if first then first.DisplayName else "",
	}
end

local stationHandlers: { [string]: (Player, Couple) -> () } = {}

stationHandlers.questions = function(_player, c)
	if c.qIndex < 1 or c.qIndex > #Config.QUESTIONS then
		c.qIndex = 1
	end
	toCouple(c, Open, "questions", questionPayload(c))
end

for _, kind in { "gratitude", "memory", "dreams", "vow" } do
	stationHandlers[kind] = function(player, _c)
		local prompt = Config.PROMPTS[kind]
		Open:FireClient(player, "text", {
			kind = kind,
			title = prompt.title,
			body = prompt.body,
			placeholder = prompt.placeholder,
		})
	end
end

stationHandlers.lovemap = function(_player, c)
	if not c.lovemap.question then
		c.lovemap.question = Config.LOVE_MAP[rng:NextInteger(1, #Config.LOVE_MAP)]
		c.lovemap.answers = {}
	end
	for _, m in c.members do
		local p = partnerOf(m)
		Open:FireClient(m, "lovemap", { question = c.lovemap.question, partner = if p then p.DisplayName else nil })
	end
end

for id, base in refs.stations do
	local prompt = base:FindFirstChildOfClass("ProximityPrompt")
	if prompt then
		prompt.Triggered:Connect(function(player)
			local c = coupleOf[player]
			local handler = stationHandlers[id]
			if c and handler then
				handler(player, c)
			end
		end)
	end
end

---------------------------------------------------------------- Submissions
local lastSubmit: { [Player]: number } = {}

local function markShared(c: Couple, kind: string, player: Player): boolean
	c.sharedBy[kind] = c.sharedBy[kind] or {}
	c.sharedBy[kind][player] = true
	return everyoneIn(c, c.sharedBy[kind])
end

local submitHandlers: { [string]: (Player, Couple, any) -> () } = {}

submitHandlers.questions = function(_player, c, payload)
	local action = if typeof(payload) == "table" then payload.action else nil
	local now = os.clock()
	if now - c.lastAdvance < 0.8 then
		return -- both partners pressed Next at once
	end
	c.lastAdvance = now
	if action == "next" then
		if c.qIndex % 12 == 0 then
			award(c, "questions" .. tostring(c.qIndex // 12))
		end
		if c.qIndex >= #Config.QUESTIONS then
			c.qIndex = 0
			toCouple(c, Close, "questions")
			toCouple(c, Card, "All 36 questions", "You've walked the whole Lantern Path. Now look at each other for a moment - the Stargazing Hill is waiting.")
			return
		end
		c.qIndex += 1
	elseif action == "prev" then
		c.qIndex = math.max(1, c.qIndex - 1)
	elseif action == "skipset" then
		c.qIndex = math.min(#Config.QUESTIONS, (math.ceil(c.qIndex / 12)) * 12 + 1)
	else
		return
	end
	toCouple(c, Open, "questions", questionPayload(c))
end

submitHandlers.lovemap = function(player, c, payload)
	if typeof(payload) ~= "table" or not c.lovemap.question then
		return
	end
	local selfText = cleanAndFilter(player, payload.self)
	local guessText = if #c.members > 1 then cleanAndFilter(player, payload.guess) else ""
	if not selfText or not guessText then
		return
	end
	c.lovemap.answers[player] = { self = selfText, guess = guessText }
	if not everyoneIn(c, c.lovemap.answers) then
		Toast:FireClient(player, "Answer locked in. Waiting for your partner...")
		local p = partnerOf(player)
		if p then
			Toast:FireClient(p, player.DisplayName .. " has answered the Love Map question.")
		end
		return
	end
	local rows = {}
	for _, m in c.members do
		local p = partnerOf(m)
		local a = c.lovemap.answers[m]
		table.insert(rows, {
			name = m.DisplayName,
			self = a.self,
			partnerName = if p then p.DisplayName else nil,
			guessAboutPartner = a.guess,
		})
	end
	toCouple(c, Open, "lovemapReveal", { question = c.lovemap.question, rows = rows })
	c.lovemap.question = nil
	c.lovemap.answers = {}
	award(c, "lovemap")
end

submitHandlers.gratitude = function(player, c, payload)
	local text = cleanAndFilter(player, payload)
	if not text then
		return
	end
	floatLantern(player, text)
	local p = partnerOf(player)
	if p then
		Card:FireClient(p, player.DisplayName .. " appreciates you", text)
	end
	Toast:FireClient(player, "Your lantern is floating on the pond.")
	Close:FireClient(player, "text")
	if markShared(c, "gratitude", player) then
		award(c, "gratitude")
	elseif p then
		Toast:FireClient(player, "When " .. p.DisplayName .. " floats one too, you'll both earn a spark.")
	end
end

submitHandlers.memory = function(player, c, payload)
	local text = cleanAndFilter(player, payload)
	if not text then
		return
	end
	hangMemory(player, text)
	local p = partnerOf(player)
	if p then
		Card:FireClient(p, player.DisplayName .. " remembers...", text)
	end
	Toast:FireClient(player, "Your memory is glowing in the tree.")
	Close:FireClient(player, "text")
	if markShared(c, "memory", player) then
		award(c, "memory")
	end
end

submitHandlers.dreams = function(player, c, payload)
	local text = cleanAndFilter(player, payload)
	if not text then
		return
	end
	c.dreams[player] = text
	Close:FireClient(player, "text")
	if not everyoneIn(c, c.dreams) then
		Toast:FireClient(player, "Your wish is in the well. It'll rise when your partner makes theirs.")
		return
	end
	local list = {}
	for _, m in c.members do
		table.insert(list, { name = m.DisplayName, text = c.dreams[m] })
		wishStar(c.dreams[m])
	end
	toCouple(c, Open, "reveal", { title = "Your wishes, side by side", items = list, footer = "Pick one. Put a date on it. Tonight." })
	c.dreams = {}
	award(c, "dreams")
end

submitHandlers.vow = function(player, c, payload)
	local text = cleanAndFilter(player, payload)
	if not text then
		return
	end
	c.vows[player] = text
	Close:FireClient(player, "text")
	if not everyoneIn(c, c.vows) then
		Toast:FireClient(player, "Promise sealed. Waiting for your partner's...")
		return
	end
	local list = {}
	for _, m in c.members do
		table.insert(list, { name = m.DisplayName, text = c.vows[m] })
	end
	toCouple(c, Open, "reveal", { title = "Your promises", items = list, footer = "Now say them out loud. Then hug for at least 20 seconds." })
	fireworks()
	award(c, "vow")
	c.vows = {}
end

Submit.OnServerEvent:Connect(function(player, kind, payload)
	local now = os.clock()
	if lastSubmit[player] and now - lastSubmit[player] < 0.5 then
		return
	end
	lastSubmit[player] = now
	local c = coupleOf[player]
	local handler = if typeof(kind) == "string" then submitHandlers[kind] else nil
	if c and handler then
		handler(player, c, payload)
	end
end)

Players.PlayerRemoving:Connect(function(p)
	lastSubmit[p] = nil
end)

---------------------------------------------------------------- Bridge, pads & gate
local function playerFromPart(hit: BasePart): Player?
	local model = hit:FindFirstAncestorOfClass("Model")
	return if model then Players:GetPlayerFromCharacter(model) else nil
end

local lastFall: { [Player]: number } = {}
refs.river.Touched:Connect(function(hit)
	local player = playerFromPart(hit)
	if not player or not player.Character then
		return
	end
	if lastFall[player] and os.clock() - lastFall[player] < 1 then
		return
	end
	lastFall[player] = os.clock()
	player.Character:PivotTo(CFrame.new(refs.bridgeRespawn))
	Toast:FireClient(player, "Splash! Try again - and maybe hold on to each other this time.")
end)

local function onPad(pad: BasePart, root: BasePart): boolean
	local rel = pad.CFrame:PointToObjectSpace(root.Position)
	return math.abs(rel.X) <= pad.Size.X / 2 + 0.5 and math.abs(rel.Z) <= pad.Size.Z / 2 + 0.5 and rel.Y > 0 and rel.Y < 7
end

local gateOpen = false
local gate: BasePart = refs.gate
local function openGate(couples: { Couple })
	for _, c in couples do
		award(c, "bridge")
	end
	if gateOpen then
		return
	end
	gateOpen = true
	gate.CanCollide = false
	TweenService:Create(gate, TweenInfo.new(0.6), { Transparency = 1 }):Play()
	for _, c in couples do
		toCouple(c, Toast, "The gate opens for the two of you.")
	end
	task.delay(10, function()
		gate.CanCollide = true
		TweenService:Create(gate, TweenInfo.new(0.6), { Transparency = 0.3 }):Play()
		gateOpen = false
	end)
end

task.spawn(function()
	while true do
		task.wait(0.25)
		local onA, onB = {}, {}
		for _, p in Players:GetPlayers() do
			local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") then
				if onPad(refs.padA, root) then
					table.insert(onA, p)
				elseif onPad(refs.padB, root) then
					table.insert(onB, p)
				end
			end
		end
		-- Look for a couple with one partner on each pad (or a solo player on either pad).
		local ready: { Couple } = {}
		for _, a in onA do
			for _, b in onB do
				if coupleOf[a] and coupleOf[a] == coupleOf[b] then
					table.insert(ready, coupleOf[a])
				end
			end
		end
		for _, p in table.move(onB, 1, #onB, #onA + 1, table.clone(onA)) do
			local c = coupleOf[p]
			if c and #c.members == 1 then
				table.insert(ready, c)
			end
		end
		if #ready > 0 then
			openGate(ready)
		end
	end
end)

---------------------------------------------------------------- Stargazing Hill
local seatA: Seat = refs.seatA
local seatB: Seat = refs.seatB
local gazing: Couple? = nil

local function seatedPlayer(seat: Seat): Player?
	local hum = seat.Occupant
	return if hum then Players:GetPlayerFromCharacter(hum.Parent) else nil
end

local function stopGaze(reason: string?)
	local c = gazing
	if not c then
		return
	end
	gazing = nil
	c.gazeToken += 1
	toCouple(c, Close, "gaze")
	if reason then
		toCouple(c, Toast, reason)
	end
end

local function checkSeats()
	local a, b = seatedPlayer(seatA), seatedPlayer(seatB)
	if gazing then
		local still = a and b and coupleOf[a] == gazing and coupleOf[b] == gazing
		if not still then
			stopGaze("The gaze was broken - sit back down whenever you're ready.")
		end
		return
	end
	local who = a or b
	if not who then
		return
	end
	local c = coupleOf[who]
	if not c then
		return
	end
	local together = a and b and coupleOf[a] == coupleOf[b]
	if not together then
		if #c.members > 1 and not (a and b) then
			Toast:FireClient(who, "Ask your partner to sit across from you.")
		end
		return
	end
	gazing = c
	c.gazeToken += 1
	local token = c.gazeToken
	for _, m in c.members do
		local p = partnerOf(m)
		Open:FireClient(m, "gaze", { seconds = Config.GAZE_SECONDS, partner = p })
	end
	task.delay(Config.GAZE_SECONDS, function()
		if gazing == c and c.gazeToken == token then
			award(c, "gaze")
			stopGaze(nil)
			toCouple(c, Card, "Four minutes", "Whatever you felt just now - say it. Out loud. Right now.")
		end
	end)
end

seatA:GetPropertyChangedSignal("Occupant"):Connect(checkSeats)
seatB:GetPropertyChangedSignal("Occupant"):Connect(checkSeats)

---------------------------------------------------------------- Optional music
if Config.MUSIC_ID ~= "" then
	local s = Instance.new("Sound")
	s.SoundId = Config.MUSIC_ID
	s.Looped = true
	s.Volume = 0.35
	s.Parent = workspace
	s:Play()
end

print("[Rekindle] World ready.")
