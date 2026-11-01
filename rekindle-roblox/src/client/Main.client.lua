-- Rekindle client: all UI (spark meter, station dialogs, partner cards,
-- the four-minute gaze) lives here.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera
local remotes = ReplicatedStorage:WaitForChild("RekindleRemotes")
local Open = remotes:WaitForChild("Open") :: RemoteEvent
local Close = remotes:WaitForChild("Close") :: RemoteEvent
local Submit = remotes:WaitForChild("Submit") :: RemoteEvent
local Toast = remotes:WaitForChild("Toast") :: RemoteEvent
local Card = remotes:WaitForChild("Card") :: RemoteEvent
local Spark = remotes:WaitForChild("Spark") :: RemoteEvent
local PartnerRemote = remotes:WaitForChild("Partner") :: RemoteEvent

local ROSE = Color3.fromRGB(255, 120, 160)
local BLUSH = Color3.fromRGB(255, 225, 232)
local PLUM = Color3.fromRGB(90, 40, 70)
local CREAM = Color3.fromRGB(255, 249, 244)
local GOLD = Color3.fromRGB(255, 205, 120)

---------------------------------------------------------------- UI helpers
local function make(class: string, props: { [string]: any }, children: { Instance }?): any
	local inst = Instance.new(class)
	for k, v in props do
		if k ~= "Parent" then
			(inst :: any)[k] = v
		end
	end
	for _, child in children or {} do
		child.Parent = inst
	end
	if props.Parent then
		inst.Parent = props.Parent
	end
	return inst
end

local function corner(r: number)
	return make("UICorner", { CornerRadius = UDim.new(0, r) })
end

local function pad(px: number)
	return make("UIPadding", {
		PaddingTop = UDim.new(0, px),
		PaddingBottom = UDim.new(0, px),
		PaddingLeft = UDim.new(0, px),
		PaddingRight = UDim.new(0, px),
	})
end

local function label(text: string, size: number, props: { [string]: any }?)
	local l = make("TextLabel", {
		BackgroundTransparency = 1,
		Text = text,
		TextSize = size,
		Font = Enum.Font.Gotham,
		TextColor3 = PLUM,
		TextWrapped = true,
		AutomaticSize = Enum.AutomaticSize.Y,
		Size = UDim2.new(1, 0, 0, 0),
		TextXAlignment = Enum.TextXAlignment.Left,
	})
	for k, v in props or {} do
		l[k] = v
	end
	return l
end

local function button(text: string, primary: boolean, onClick: () -> ())
	local b = make("TextButton", {
		Text = text,
		Font = Enum.Font.GothamBold,
		TextSize = 18,
		AutoButtonColor = true,
		BackgroundColor3 = if primary then ROSE else BLUSH,
		TextColor3 = if primary then Color3.new(1, 1, 1) else PLUM,
		Size = UDim2.fromOffset(0, 44),
		AutomaticSize = Enum.AutomaticSize.X,
	}, { corner(22), make("UIPadding", { PaddingLeft = UDim.new(0, 20), PaddingRight = UDim.new(0, 20) }) })
	b.Activated:Connect(onClick)
	return b
end

local function textBox(placeholder: string, height: number)
	return make("TextBox", {
		Text = "",
		PlaceholderText = placeholder,
		PlaceholderColor3 = Color3.fromRGB(190, 150, 165),
		ClearTextOnFocus = false,
		MultiLine = true,
		TextWrapped = true,
		TextXAlignment = Enum.TextXAlignment.Left,
		TextYAlignment = Enum.TextYAlignment.Top,
		Font = Enum.Font.Gotham,
		TextSize = 18,
		TextColor3 = PLUM,
		BackgroundColor3 = Color3.new(1, 1, 1),
		Size = UDim2.new(1, 0, 0, height),
	}, { corner(10), pad(10), make("UIStroke", { Color = BLUSH, Thickness = 2 }) })
end

---------------------------------------------------------------- Root GUI
local gui = make("ScreenGui", {
	Name = "Rekindle",
	ResetOnSpawn = false,
	IgnoreGuiInset = true,
	ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
	Parent = player:WaitForChild("PlayerGui"),
})

-- Top bar: partner + spark meter
local topBar = make("Frame", {
	BackgroundColor3 = CREAM,
	BackgroundTransparency = 0.1,
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 48),
	Size = UDim2.fromOffset(0, 54),
	AutomaticSize = Enum.AutomaticSize.X,
	Parent = gui,
}, {
	corner(27),
	make("UIPadding", { PaddingLeft = UDim.new(0, 18), PaddingRight = UDim.new(0, 18) }),
	make("UIListLayout", {
		FillDirection = Enum.FillDirection.Horizontal,
		VerticalAlignment = Enum.VerticalAlignment.Center,
		Padding = UDim.new(0, 14),
		SortOrder = Enum.SortOrder.LayoutOrder,
	}),
})
local partnerLabel = label("Waiting for your partner...", 16, {
	AutomaticSize = Enum.AutomaticSize.X,
	Size = UDim2.fromOffset(0, 20),
	TextWrapped = false,
	Font = Enum.Font.GothamMedium,
	LayoutOrder = 1,
	Parent = topBar,
})
local heartsRow = make("Frame", {
	BackgroundTransparency = 1,
	Size = UDim2.fromOffset(0, 26),
	AutomaticSize = Enum.AutomaticSize.X,
	LayoutOrder = 2,
	Parent = topBar,
}, { make("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 4), SortOrder = Enum.SortOrder.LayoutOrder }) })
local hearts: { TextLabel } = {}
local function ensureHearts(total: number)
	while #hearts < total do
		local h = label("♥", 24, {
			Size = UDim2.fromOffset(22, 26),
			AutomaticSize = Enum.AutomaticSize.None,
			TextXAlignment = Enum.TextXAlignment.Center,
			TextColor3 = Color3.fromRGB(230, 205, 212),
			Font = Enum.Font.GothamBold,
			LayoutOrder = #hearts + 1,
			Parent = heartsRow,
		})
		table.insert(hearts, h)
	end
end

-- Toasts
local toastStack = make("Frame", {
	BackgroundTransparency = 1,
	AnchorPoint = Vector2.new(0.5, 1),
	Position = UDim2.new(0.5, 0, 1, -110),
	Size = UDim2.new(0.9, 0, 0, 200),
	Parent = gui,
}, {
	make("UIListLayout", {
		VerticalAlignment = Enum.VerticalAlignment.Bottom,
		HorizontalAlignment = Enum.HorizontalAlignment.Center,
		Padding = UDim.new(0, 8),
		SortOrder = Enum.SortOrder.LayoutOrder,
	}),
})
local toastOrder = 0
local function showToast(text: string, color: Color3?)
	toastOrder += 1
	local t = make("TextLabel", {
		Text = text,
		Font = Enum.Font.GothamMedium,
		TextSize = 17,
		TextColor3 = Color3.new(1, 1, 1),
		BackgroundColor3 = color or PLUM,
		BackgroundTransparency = 0.15,
		TextWrapped = true,
		Size = UDim2.fromOffset(420, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		LayoutOrder = toastOrder,
		Parent = toastStack,
	}, { corner(14), pad(12), make("UISizeConstraint", { MaxSize = Vector2.new(520, 200) }) })
	task.delay(5, function()
		TweenService:Create(t, TweenInfo.new(0.5), { BackgroundTransparency = 1, TextTransparency = 1 }):Play()
		task.wait(0.5)
		t:Destroy()
	end)
end

---------------------------------------------------------------- Modal
local dim = make("Frame", {
	BackgroundColor3 = Color3.new(0, 0, 0),
	BackgroundTransparency = 0.55,
	Size = UDim2.fromScale(1, 1),
	Visible = false,
	ZIndex = 5,
	Parent = gui,
})
local modal = make("Frame", {
	BackgroundColor3 = CREAM,
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.fromScale(0.5, 0.5),
	Size = UDim2.new(0.92, 0, 0, 0),
	AutomaticSize = Enum.AutomaticSize.Y,
	Parent = dim,
}, {
	corner(22),
	pad(24),
	make("UISizeConstraint", { MaxSize = Vector2.new(620, 900) }),
	make("UIStroke", { Color = ROSE, Thickness = 3 }),
	make("UIListLayout", { Padding = UDim.new(0, 14), SortOrder = Enum.SortOrder.LayoutOrder }),
})
local modalKind: string? = nil

local function clearModal()
	for _, child in modal:GetChildren() do
		if child:IsA("GuiObject") then
			child:Destroy()
		end
	end
end

local function closeModal()
	modalKind = nil
	dim.Visible = false
	clearModal()
end

local function openModal(kind: string, title: string, subtitle: string?)
	clearModal()
	modalKind = kind
	dim.Visible = true
	label(title, 30, { Font = Enum.Font.FredokaOne, TextColor3 = ROSE, LayoutOrder = 1, Parent = modal })
	if subtitle then
		label(subtitle, 14, { TextColor3 = Color3.fromRGB(170, 120, 140), Font = Enum.Font.GothamMedium, LayoutOrder = 2, Parent = modal })
	end
end

local function buttonRow(order: number, buttons: { GuiObject })
	for i, b in buttons do
		b.LayoutOrder = i
	end
	return make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.new(1, 0, 0, 44),
		LayoutOrder = order,
		Parent = modal,
	}, {
		make("UIListLayout", {
			FillDirection = Enum.FillDirection.Horizontal,
			HorizontalAlignment = Enum.HorizontalAlignment.Right,
			Padding = UDim.new(0, 10),
			SortOrder = Enum.SortOrder.LayoutOrder,
		}),
		table.unpack(buttons),
	})
end

---------------------------------------------------------------- Partner card (doesn't block the modal)
local cardFrame = make("Frame", {
	BackgroundColor3 = Color3.new(1, 1, 1),
	AnchorPoint = Vector2.new(1, 0),
	Position = UDim2.new(1, -20, 0, 120),
	Size = UDim2.fromOffset(340, 0),
	AutomaticSize = Enum.AutomaticSize.Y,
	Visible = false,
	ZIndex = 10,
	Parent = gui,
}, {
	corner(18),
	pad(18),
	make("UIStroke", { Color = GOLD, Thickness = 3 }),
	make("UIListLayout", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder }),
})
local cardTitle = label("", 20, { Font = Enum.Font.FredokaOne, TextColor3 = ROSE, LayoutOrder = 1, Parent = cardFrame })
local cardBody = label("", 18, { LayoutOrder = 2, Parent = cardFrame })
local cardClose = button("Thank you ♥", true, function()
	cardFrame.Visible = false
end)
cardClose.LayoutOrder = 3
cardClose.Parent = cardFrame

local function showCard(title: string, body: string)
	cardTitle.Text = title
	cardBody.Text = "\"" .. body .. "\""
	if string.find(title, "All 36") or string.find(title, "Four minutes") then
		cardBody.Text = body
	end
	cardFrame.Visible = true
	cardFrame.Position = UDim2.new(1, 380, 0, 120)
	TweenService:Create(cardFrame, TweenInfo.new(0.5, Enum.EasingStyle.Back), { Position = UDim2.new(1, -20, 0, 120) }):Play()
end

---------------------------------------------------------------- Station screens
local screens: { [string]: (any) -> () } = {}

screens.questions = function(data)
	openModal("questions", "Lantern Path", ("Set %d of 3  •  Question %d of %d"):format(data.set, data.index, data.total))
	label(data.text, 24, { Font = Enum.Font.GothamMedium, LayoutOrder = 3, Parent = modal })
	label(("%s answers first. Listen fully, then switch. No phones, no rushing."):format(data.first), 15, {
		TextColor3 = Color3.fromRGB(150, 110, 130),
		LayoutOrder = 4,
		Parent = modal,
	})
	buttonRow(5, {
		button("Close", false, closeModal),
		button("Back", false, function()
			Submit:FireServer("questions", { action = "prev" })
		end),
		button(if data.index % 12 == 0 then "Finish set ♥" else "Next question", true, function()
			Submit:FireServer("questions", { action = "next" })
		end),
	})
end

screens.lovemap = function(data)
	openModal("lovemap", "Love Map Bench", "How well do you still know each other?")
	label(data.question, 24, { Font = Enum.Font.GothamMedium, LayoutOrder = 3, Parent = modal })
	label("Your own answer:", 15, { Font = Enum.Font.GothamBold, LayoutOrder = 4, Parent = modal })
	local selfBox = textBox("About me...", 60)
	selfBox.LayoutOrder = 5
	selfBox.Parent = modal
	local guessBox
	if data.partner then
		label(("Your guess for %s:"):format(data.partner), 15, { Font = Enum.Font.GothamBold, LayoutOrder = 6, Parent = modal })
		guessBox = textBox("I think they'd say...", 60)
		guessBox.LayoutOrder = 7
		guessBox.Parent = modal
	end
	buttonRow(8, {
		button("Close", false, closeModal),
		button("Lock it in", true, function()
			if selfBox.Text == "" or (guessBox and guessBox.Text == "") then
				showToast("Fill in both answers first.")
				return
			end
			Submit:FireServer("lovemap", { self = selfBox.Text, guess = if guessBox then guessBox.Text else "" })
			closeModal()
		end),
	})
end

screens.lovemapReveal = function(data)
	openModal("lovemapReveal", "The reveal", data.question)
	local order = 3
	for _, row in data.rows do
		label(("%s said: \"%s\""):format(row.name, row.self), 19, { Font = Enum.Font.GothamBold, LayoutOrder = order, Parent = modal })
		order += 1
		if row.partnerName then
			label(("...and guessed %s would say: \"%s\""):format(row.partnerName, row.guessAboutPartner), 17, {
				LayoutOrder = order,
				Parent = modal,
			})
			order += 1
		end
	end
	label("Got it right? Celebrate. Got it wrong? Even better - ask them to tell you more.", 15, {
		TextColor3 = Color3.fromRGB(150, 110, 130),
		LayoutOrder = order,
		Parent = modal,
	})
	buttonRow(order + 1, { button("Close", true, closeModal) })
end

screens.text = function(data)
	openModal("text", data.title)
	label(data.body, 19, { LayoutOrder = 3, Parent = modal })
	local box = textBox(data.placeholder, 110)
	box.LayoutOrder = 4
	box.Parent = modal
	buttonRow(5, {
		button("Close", false, closeModal),
		button("Send ♥", true, function()
			if box.Text == "" then
				return
			end
			Submit:FireServer(data.kind, box.Text)
		end),
	})
end

screens.reveal = function(data)
	openModal("reveal", data.title)
	local order = 3
	for _, item in data.items do
		label(item.name, 15, { Font = Enum.Font.GothamBold, TextColor3 = ROSE, LayoutOrder = order, Parent = modal })
		label("\"" .. item.text .. "\"", 21, { LayoutOrder = order + 1, Parent = modal })
		order += 2
	end
	if data.footer then
		label(data.footer, 15, { TextColor3 = Color3.fromRGB(150, 110, 130), LayoutOrder = order, Parent = modal })
	end
	buttonRow(order + 1, { button("Close", true, closeModal) })
end

screens.finale = function(data)
	openModal("finale", "Spark rekindled", data.names)
	label("You earned every spark in the garden. The game ends here - the rest is up to you two.", 19, {
		LayoutOrder = 3,
		Parent = modal,
	})
	label(
		"Keep it going:\n• Ask one Lantern question at dinner each night this week.\n• Say one specific thank-you a day.\n• Plan something new together - novelty keeps the spark alive.\n• Six-second kiss when you say goodbye and hello.",
		16,
		{ LayoutOrder = 4, Parent = modal }
	)
	buttonRow(5, { button("Together ♥", true, closeModal) })
end

---------------------------------------------------------------- Four-minute gaze
local gazeOverlay = make("Frame", {
	BackgroundTransparency = 1,
	Size = UDim2.fromScale(1, 1),
	Visible = false,
	Parent = gui,
})
for _, cfg in {
	{ UDim2.new(1, 0, 0.12, 0), UDim2.fromScale(0, 0) },
	{ UDim2.new(1, 0, 0.12, 0), UDim2.fromScale(0, 0.88) },
} do
	make("Frame", { BackgroundColor3 = Color3.new(0, 0, 0), BorderSizePixel = 0, Size = cfg[1], Position = cfg[2], Parent = gazeOverlay })
end
local gazeText = label("", 20, {
	AnchorPoint = Vector2.new(0.5, 1),
	Position = UDim2.new(0.5, 0, 1, -20),
	Size = UDim2.new(0.9, 0, 0, 0),
	TextXAlignment = Enum.TextXAlignment.Center,
	TextColor3 = Color3.new(1, 1, 1),
	Font = Enum.Font.GothamMedium,
	Parent = gazeOverlay,
})

local gazeConn: RBXScriptConnection? = nil
local savedClock: number? = nil

local function setOwnTransparency(value: number)
	local char = player.Character
	if not char then
		return
	end
	for _, d in char:GetDescendants() do
		if d:IsA("BasePart") or d:IsA("Decal") then
			d.LocalTransparencyModifier = value
		end
	end
end

local function endGaze()
	if gazeConn then
		gazeConn:Disconnect()
		gazeConn = nil
	end
	gazeOverlay.Visible = false
	camera.CameraType = Enum.CameraType.Custom
	camera.FieldOfView = 70
	setOwnTransparency(0)
	if savedClock then
		TweenService:Create(Lighting, TweenInfo.new(3), { ClockTime = savedClock }):Play()
		savedClock = nil
	end
end

screens.gaze = function(data)
	closeModal()
	endGaze()
	local partner: Player? = data.partner
	local endsAt = os.clock() + data.seconds
	gazeOverlay.Visible = true
	savedClock = Lighting.ClockTime
	TweenService:Create(Lighting, TweenInfo.new(8), { ClockTime = 21.5 }):Play() -- let the stars come out
	camera.CameraType = Enum.CameraType.Scriptable
	gazeConn = RunService.RenderStepped:Connect(function()
		local remaining = math.max(0, endsAt - os.clock())
		local elapsed = data.seconds - remaining
		local hint
		if elapsed < 20 then
			hint = "Look into each other's eyes. No talking. It's okay to smile - or to feel awkward."
		elseif elapsed < 120 then
			hint = "Just stay here. Notice the person you chose."
		elseif elapsed < 200 then
			hint = "Think of the first time you saw them."
		else
			hint = "Almost there. Stay with them."
		end
		local secs = math.ceil(remaining)
		gazeText.Text = ("%s\n%d:%02d"):format(hint, secs // 60, secs % 60)

		local myChar = player.Character
		local myHead = myChar and myChar:FindFirstChild("Head")
		local theirChar = partner and partner.Character
		local theirHead = theirChar and theirChar:FindFirstChild("Head")
		if myHead and theirHead and myHead:IsA("BasePart") and theirHead:IsA("BasePart") then
			setOwnTransparency(1)
			local eye = myHead.Position + Vector3.new(0, 0.2, 0)
			local target = theirHead.Position + Vector3.new(0, 0.2, 0)
			-- Step slightly toward them so the camera sits in front of our own face.
			local dir = (target - eye).Unit
			camera.CFrame = CFrame.lookAt(eye + dir * 0.6, target)
			camera.FieldOfView = 40
		end
	end)
end

---------------------------------------------------------------- Remote wiring
Open.OnClientEvent:Connect(function(kind: string, data: any)
	local screen = screens[kind]
	if screen then
		screen(data)
	end
end)

Close.OnClientEvent:Connect(function(kind: string)
	if kind == "gaze" then
		endGaze()
	elseif modalKind == kind then
		closeModal()
	end
end)

Toast.OnClientEvent:Connect(function(text: string)
	showToast(text)
end)

Card.OnClientEvent:Connect(showCard)

Spark.OnClientEvent:Connect(function(earned: number, total: number, newLabel: string?)
	ensureHearts(total)
	for i, h in hearts do
		local lit = i <= earned
		h.TextColor3 = if lit then ROSE else Color3.fromRGB(230, 205, 212)
	end
	if newLabel and hearts[earned] then
		showToast("✦ Spark earned: " .. newLabel, ROSE)
		local h = hearts[earned]
		h.TextSize = 40
		TweenService:Create(h, TweenInfo.new(0.6, Enum.EasingStyle.Back), { TextSize = 24 }):Play()
	end
end)

PartnerRemote.OnClientEvent:Connect(function(name: string?)
	if name then
		partnerLabel.Text = "With " .. name .. " ♥"
	else
		partnerLabel.Text = "Waiting for your partner..."
	end
end)

player.CharacterAdded:Connect(function()
	endGaze()
end)

showToast("Welcome to Rekindle. Walk the path together - every station earns a spark.", ROSE)
