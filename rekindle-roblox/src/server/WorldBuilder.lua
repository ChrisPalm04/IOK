-- Builds the whole Rekindle map procedurally, so the game works from a blank
-- Baseplate with nothing but these scripts.

local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")

local WorldBuilder = {}

local COLORS = {
	grass = Color3.fromRGB(110, 160, 95),
	path = Color3.fromRGB(214, 196, 170),
	wood = Color3.fromRGB(140, 98, 64),
	stone = Color3.fromRGB(170, 165, 160),
	rose = Color3.fromRGB(255, 120, 160),
	blush = Color3.fromRGB(255, 190, 205),
	gold = Color3.fromRGB(255, 205, 120),
	water = Color3.fromRGB(90, 160, 220),
	leaf = Color3.fromRGB(80, 140, 90),
	blossom = Color3.fromRGB(255, 170, 200),
}
WorldBuilder.COLORS = COLORS

local world: Folder

local function part(props: { [string]: any }): BasePart
	local shape = props.Shape
	local p: BasePart
	if props.Class then
		p = Instance.new(props.Class)
	else
		p = Instance.new("Part")
	end
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in props do
		if k ~= "Class" and k ~= "Parent" and k ~= "Shape" then
			(p :: any)[k] = v
		end
	end
	if shape then
		(p :: any).Shape = shape
	end
	p.Parent = props.Parent or world
	return p
end

local function billboard(adornee: BasePart, text: string, offsetY: number, color: Color3?, size: number?)
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.fromOffset(260, 60)
	gui.StudsOffset = Vector3.new(0, offsetY, 0)
	gui.AlwaysOnTop = false
	gui.MaxDistance = size or 80
	gui.Adornee = adornee
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Text = text
	label.TextScaled = true
	label.Font = Enum.Font.FredokaOne
	label.TextColor3 = color or Color3.new(1, 1, 1)
	label.TextStrokeTransparency = 0.4
	label.TextStrokeColor3 = Color3.fromRGB(120, 40, 70)
	label.Parent = gui
	gui.Parent = adornee
	return gui, label
end
WorldBuilder.billboard = billboard

local function lamp(pos: Vector3)
	part({ Name = "LampPost", Size = Vector3.new(0.6, 9, 0.6), Position = pos + Vector3.new(0, 4.5, 0), Color = COLORS.wood })
	local bulb = part({
		Name = "Lantern",
		Size = Vector3.new(1.6, 1.6, 1.6),
		Position = pos + Vector3.new(0, 9.4, 0),
		Color = COLORS.gold,
		Material = Enum.Material.Neon,
		CanCollide = false,
	})
	local light = Instance.new("PointLight")
	light.Color = COLORS.gold
	light.Range = 18
	light.Brightness = 1.4
	light.Parent = bulb
end

local function tree(pos: Vector3, canopyColor: Color3, scale: number?)
	local s = scale or 1
	part({ Name = "Trunk", Size = Vector3.new(2 * s, 12 * s, 2 * s), Position = pos + Vector3.new(0, 6 * s, 0), Color = COLORS.wood, Material = Enum.Material.Wood })
	local canopy = part({
		Name = "Canopy",
		Shape = Enum.PartType.Ball,
		Size = Vector3.new(12 * s, 12 * s, 12 * s),
		Position = pos + Vector3.new(0, 14 * s, 0),
		Color = canopyColor,
		Material = Enum.Material.Grass,
	})
	return canopy
end

local function flowerPatch(center: Vector3, count: number)
	local rng = Random.new(math.floor(center.X * 13 + center.Z * 7))
	local palette = { COLORS.rose, COLORS.blush, COLORS.gold, Color3.fromRGB(200, 160, 255), Color3.new(1, 1, 1) }
	for _ = 1, count do
		local offset = Vector3.new(rng:NextNumber(-6, 6), 0, rng:NextNumber(-6, 6))
		part({
			Name = "Flower",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(0.9, 0.9, 0.9),
			Position = center + offset + Vector3.new(0, 1.4, 0),
			Color = palette[rng:NextInteger(1, #palette)],
			CanCollide = false,
		})
	end
end

-- A pedestal with a ProximityPrompt; the server wires the prompt by its StationId.
local function station(id: string, title: string, action: string, pos: Vector3): (BasePart, ProximityPrompt)
	local base = part({
		Name = "Station_" .. id,
		Size = Vector3.new(4, 3, 4),
		Position = pos + Vector3.new(0, 1.5, 0),
		Color = COLORS.stone,
		Material = Enum.Material.Marble,
	})
	local heart = part({
		Name = "Glow",
		Size = Vector3.new(1.6, 1.6, 1.6),
		Position = pos + Vector3.new(0, 4.2, 0),
		Color = COLORS.rose,
		Material = Enum.Material.Neon,
		CanCollide = false,
		Orientation = Vector3.new(0, 0, 45),
	})
	TweenService:Create(heart, TweenInfo.new(3, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true), {
		Position = heart.Position + Vector3.new(0, 0.8, 0),
		Orientation = Vector3.new(0, 180, 45),
	}):Play()
	billboard(base, title, 6, COLORS.blush)

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = action
	prompt.ObjectText = title
	prompt.HoldDuration = 0.3
	prompt.MaxActivationDistance = 12
	prompt.RequiresLineOfSight = false
	prompt.Parent = base
	base:SetAttribute("StationId", id)
	return base, prompt
end

local function setupLighting()
	Lighting.ClockTime = 18.1 -- golden hour, the most flattering light there is
	Lighting.Brightness = 2
	Lighting.Ambient = Color3.fromRGB(120, 90, 110)
	Lighting.OutdoorAmbient = Color3.fromRGB(170, 130, 140)
	Lighting.GeographicLatitude = 30

	local atmosphere = Instance.new("Atmosphere")
	atmosphere.Density = 0.32
	atmosphere.Color = Color3.fromRGB(255, 200, 190)
	atmosphere.Decay = Color3.fromRGB(200, 120, 160)
	atmosphere.Glare = 0.4
	atmosphere.Haze = 1.6
	atmosphere.Parent = Lighting

	local bloom = Instance.new("BloomEffect")
	bloom.Intensity = 0.6
	bloom.Size = 30
	bloom.Threshold = 1.6
	bloom.Parent = Lighting

	local cc = Instance.new("ColorCorrectionEffect")
	cc.TintColor = Color3.fromRGB(255, 240, 235)
	cc.Saturation = 0.12
	cc.Contrast = 0.05
	cc.Parent = Lighting
end

function WorldBuilder.build()
	local existing = workspace:FindFirstChild("RekindleWorld")
	if existing then
		existing:Destroy()
	end
	world = Instance.new("Folder")
	world.Name = "RekindleWorld"
	world.Parent = workspace

	local default = workspace:FindFirstChild("Baseplate")
	if default then
		default:Destroy()
	end
	setupLighting()

	local refs: { [string]: any } = { stations = {} }

	-- Ground: start meadow, a chasm, then the long garden.
	part({ Name = "StartMeadow", Size = Vector3.new(160, 2, 120), Position = Vector3.new(0, 0, 0), Color = COLORS.grass, Material = Enum.Material.Grass })
	part({ Name = "Garden", Size = Vector3.new(160, 2, 340), Position = Vector3.new(0, 0, 290), Color = COLORS.grass, Material = Enum.Material.Grass })
	local river = part({
		Name = "River",
		Size = Vector3.new(400, 2, 60),
		Position = Vector3.new(0, -40, 90),
		Color = COLORS.water,
		Material = Enum.Material.Glass,
		Transparency = 0.2,
	})
	refs.river = river
	-- Chasm walls so it reads as a canyon.
	part({ Name = "CliffA", Size = Vector3.new(160, 40, 2), Position = Vector3.new(0, -20, 59), Color = Color3.fromRGB(150, 120, 100), Material = Enum.Material.Rock })
	part({ Name = "CliffB", Size = Vector3.new(160, 40, 2), Position = Vector3.new(0, -20, 121), Color = Color3.fromRGB(150, 120, 100), Material = Enum.Material.Rock })

	-- Invisible boundary.
	for _, cfg in {
		{ Vector3.new(2, 60, 520), Vector3.new(-81, 30, 200) },
		{ Vector3.new(2, 60, 520), Vector3.new(81, 30, 200) },
		{ Vector3.new(164, 60, 2), Vector3.new(0, 30, -61) },
		{ Vector3.new(164, 60, 2), Vector3.new(0, 30, 461) },
	} do
		part({ Name = "Boundary", Size = cfg[1], Position = cfg[2], Transparency = 1 })
	end

	-- Spawn.
	local spawn = part({
		Class = "SpawnLocation",
		Name = "Spawn",
		Size = Vector3.new(12, 1, 12),
		Position = Vector3.new(0, 1.5, 0),
		Color = COLORS.blush,
		Material = Enum.Material.SmoothPlastic,
	}) :: SpawnLocation
	spawn.Duration = 0
	billboard(spawn, "Welcome to Rekindle - find each other, then walk the path together", 8, COLORS.gold, 120)
	refs.spawn = spawn

	-- Path down the middle.
	part({ Name = "PathA", Size = Vector3.new(8, 0.2, 54), Position = Vector3.new(0, 1.1, 33), Color = COLORS.path, Material = Enum.Material.Slate })
	part({ Name = "PathB", Size = Vector3.new(8, 0.2, 320), Position = Vector3.new(0, 1.1, 280), Color = COLORS.path, Material = Enum.Material.Slate })
	for z = 10, 440, 30 do
		for _, spot in { Vector3.new(-7, 1, z), Vector3.new(7, 1, z + 15) } do
			if spot.Z < 55 or spot.Z > 125 then -- no lamps floating over the canyon
				lamp(spot)
			end
		end
	end

	-- Decorative trees and flowers.
	local rng = Random.new(42)
	for _ = 1, 40 do
		local x = rng:NextNumber(30, 72) * (if rng:NextNumber() < 0.5 then -1 else 1)
		local z = rng:NextNumber(-50, 450)
		if z < 50 or z > 130 then
			local col = if rng:NextNumber() < 0.5 then COLORS.blossom else COLORS.leaf
			tree(Vector3.new(x, 1, z), col, rng:NextNumber(0.8, 1.3))
		end
	end
	for _ = 1, 30 do
		local x = rng:NextNumber(10, 70) * (if rng:NextNumber() < 0.5 then -1 else 1)
		local z = rng:NextNumber(-50, 450)
		if z < 55 or z > 125 then
			flowerPatch(Vector3.new(x, 0, z), 8)
		end
	end

	---------------------------------------------------------------- Swaying Bridge
	local planks = {}
	for i = 0, 14 do
		local z = 62 + i * 4
		local plank = part({
			Name = "Plank",
			Size = Vector3.new(7, 0.6, 3.6),
			Position = Vector3.new(0, 0.7, z),
			Color = COLORS.wood,
			Material = Enum.Material.WoodPlanks,
		})
		table.insert(planks, plank)
		-- Gentle sway: enough to raise the heart rate, not enough to throw anyone off.
		local tilt = if i % 2 == 0 then 5 else -5
		local tween = TweenService:Create(
			plank,
			TweenInfo.new(1.6 + (i % 3) * 0.25, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true, i * 0.12),
			{ CFrame = plank.CFrame * CFrame.Angles(0, 0, math.rad(tilt)) + Vector3.new(0, -0.4, 0) }
		)
		tween:Play()
	end
	for _, x in { -3.8, 3.8 } do
		part({ Name = "Rope", Size = Vector3.new(0.3, 0.3, 60), Position = Vector3.new(x, 3.5, 90), Color = Color3.fromRGB(200, 170, 120), CanCollide = false })
	end
	for _, z in { 60, 120 } do
		for _, x in { -3.8, 3.8 } do
			part({ Name = "BridgePost", Size = Vector3.new(0.8, 5, 0.8), Position = Vector3.new(x, 3.5, z), Color = COLORS.wood })
		end
	end
	local bridgeSign = part({ Name = "BridgeSign", Size = Vector3.new(6, 0.4, 3), Position = Vector3.new(0, 1.2, 52), Color = COLORS.wood })
	billboard(bridgeSign, "The Swaying Bridge - cross it together", 6, COLORS.gold, 120)
	refs.bridgeRespawn = Vector3.new(0, 4, 50)

	-- Hand-in-hand pads and gate.
	local padA = part({ Name = "PadA", Size = Vector3.new(5, 0.4, 5), Position = Vector3.new(-5, 1.2, 130), Color = COLORS.rose, Material = Enum.Material.Neon })
	local padB = part({ Name = "PadB", Size = Vector3.new(5, 0.4, 5), Position = Vector3.new(5, 1.2, 130), Color = COLORS.rose, Material = Enum.Material.Neon })
	billboard(padA, "Stand here...", 3, COLORS.blush, 60)
	billboard(padB, "...together", 3, COLORS.blush, 60)
	local gate = part({ Name = "Gate", Size = Vector3.new(20, 14, 1.5), Position = Vector3.new(0, 8, 140), Color = COLORS.blush, Material = Enum.Material.ForceField, Transparency = 0.3 })
	part({ Name = "Hedge", Size = Vector3.new(70, 12, 4), Position = Vector3.new(-45, 7, 140), Color = COLORS.leaf, Material = Enum.Material.Grass })
	part({ Name = "Hedge", Size = Vector3.new(70, 12, 4), Position = Vector3.new(45, 7, 140), Color = COLORS.leaf, Material = Enum.Material.Grass })
	billboard(gate, "Stand on both pads at once to open", 9, COLORS.gold, 80)
	refs.padA, refs.padB, refs.gate = padA, padB, gate

	---------------------------------------------------------------- Lantern Path (36 Questions)
	local qBase = station("questions", "Lantern Path - 36 Questions", "Begin", Vector3.new(-14, 1, 175))
	refs.stations.questions = qBase
	for i = 0, 5 do
		lamp(Vector3.new(-22 - i * 2, 1, 165 + i * 4))
	end

	---------------------------------------------------------------- Love Map Bench
	local lmBase = station("lovemap", "Love Map Bench", "Play", Vector3.new(14, 1, 210))
	refs.stations.lovemap = lmBase
	part({ Name = "Bench", Size = Vector3.new(8, 1, 3), Position = Vector3.new(22, 2.5, 210), Color = COLORS.wood, Material = Enum.Material.Wood })
	part({ Name = "BenchBack", Size = Vector3.new(8, 3, 0.6), Position = Vector3.new(22, 4.5, 211.5), Color = COLORS.wood, Material = Enum.Material.Wood })

	---------------------------------------------------------------- Gratitude Pond
	local pond = part({
		Name = "Pond",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.6, 22, 22),
		CFrame = CFrame.new(-28, 1.05, 250) * CFrame.Angles(0, 0, math.rad(90)),
		Color = COLORS.water,
		Material = Enum.Material.Glass,
		Transparency = 0.15,
	})
	refs.pond = pond
	refs.stations.gratitude = station("gratitude", "Gratitude Pond", "Float a lantern", Vector3.new(-12, 1, 250))
	flowerPatch(Vector3.new(-28, 0, 264), 14)

	---------------------------------------------------------------- Memory Tree
	local canopy = tree(Vector3.new(30, 1, 290), COLORS.blossom, 2.2)
	refs.memoryCanopy = canopy
	refs.stations.memory = station("memory", "Memory Tree", "Hang a memory", Vector3.new(14, 1, 290))

	---------------------------------------------------------------- Wishing Well
	local well = part({
		Name = "Well",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(4, 10, 10),
		CFrame = CFrame.new(-26, 3, 330) * CFrame.Angles(0, 0, math.rad(90)),
		Color = COLORS.stone,
		Material = Enum.Material.Cobblestone,
	})
	part({
		Name = "WellWater",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.4, 8, 8),
		CFrame = CFrame.new(-26, 4.9, 330) * CFrame.Angles(0, 0, math.rad(90)),
		Color = COLORS.water,
		Material = Enum.Material.Neon,
		Transparency = 0.3,
	})
	refs.well = well
	refs.stations.dreams = station("dreams", "Wishing Well", "Make a wish", Vector3.new(-12, 1, 330))

	---------------------------------------------------------------- Stargazing Hill
	local hill = part({
		Name = "Hill",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(2, 26, 26),
		CFrame = CFrame.new(0, 1.5, 375) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(95, 140, 90),
		Material = Enum.Material.Grass,
	})
	billboard(hill, "Stargazing Hill - sit facing each other", 10, COLORS.gold, 100)
	local seatA = part({ Class = "Seat", Name = "GazeSeatA", Size = Vector3.new(2.5, 1, 2.5), Color = COLORS.blush })
	local seatB = part({ Class = "Seat", Name = "GazeSeatB", Size = Vector3.new(2.5, 1, 2.5), Color = COLORS.blush })
	local a, b = Vector3.new(-3, 3, 375), Vector3.new(3, 3, 375)
	seatA.CFrame = CFrame.lookAt(a, Vector3.new(b.X, a.Y, b.Z))
	seatB.CFrame = CFrame.lookAt(b, Vector3.new(a.X, b.Y, a.Z))
	refs.seatA, refs.seatB = seatA, seatB
	local stars = Instance.new("ParticleEmitter")
	stars.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	stars.Rate = 6
	stars.Lifetime = NumberRange.new(4, 7)
	stars.Speed = NumberRange.new(0.5, 1.5)
	stars.SpreadAngle = Vector2.new(180, 180)
	stars.LightEmission = 1
	stars.Color = ColorSequence.new(COLORS.gold, COLORS.blush)
	stars.Size = NumberSequence.new(0.3)
	stars.Parent = hill

	---------------------------------------------------------------- Heart Arch
	for _, x in { -7, 7 } do
		part({ Name = "ArchPillar", Size = Vector3.new(2, 16, 2), Position = Vector3.new(x, 9, 425), Color = Color3.new(1, 1, 1), Material = Enum.Material.Marble })
	end
	local archTop = part({ Name = "ArchTop", Size = Vector3.new(16, 2, 2), Position = Vector3.new(0, 17.5, 425), Color = COLORS.rose, Material = Enum.Material.Neon })
	local heartL = part({ Name = "HeartL", Shape = Enum.PartType.Ball, Size = Vector3.new(5, 5, 5), Position = Vector3.new(-1.6, 21, 425), Color = COLORS.rose, Material = Enum.Material.Neon })
	local heartR = part({ Name = "HeartR", Shape = Enum.PartType.Ball, Size = Vector3.new(5, 5, 5), Position = Vector3.new(1.6, 21, 425), Color = COLORS.rose, Material = Enum.Material.Neon })
	local heartTip = part({ Name = "HeartTip", Size = Vector3.new(4.2, 4.2, 4.2), CFrame = CFrame.new(0, 18.9, 425) * CFrame.Angles(0, 0, math.rad(45)), Color = COLORS.rose, Material = Enum.Material.Neon })
	refs.heart = { heartL, heartR, heartTip, archTop }
	refs.stations.vow = station("vow", "Heart Arch", "Renew your promise", Vector3.new(0, 1, 418))
	refs.archPosition = Vector3.new(0, 20, 425)

	return refs
end

return WorldBuilder
