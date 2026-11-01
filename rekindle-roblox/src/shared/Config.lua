--!strict
-- Rekindle: shared content and tuning.
-- Every station is built on a well-studied idea from relationship research:
--   * Swaying Bridge  - shared novelty / mild thrill (Aron's "self-expansion" & the
--                        Capilano bridge arousal studies)
--   * Lantern Path    - escalating mutual self-disclosure (Aron et al., 1997, "36 Questions")
--   * Love Map Bench  - knowing your partner's inner world (Gottman's "Love Maps")
--   * Gratitude Pond  - expressed appreciation (Algoe's "find, remind, and bind")
--   * Memory Tree     - shared positive nostalgia
--   * Wishing Well    - building a shared future / shared meaning
--   * Stargazing Hill - sustained mutual eye contact (the 4-minute gaze)
--   * Heart Arch      - renewing a promise, said out loud

local Config = {}

Config.GAME_TITLE = "Rekindle"
Config.MAX_TEXT = 200
Config.GAZE_SECONDS = 240 -- four minutes
Config.MUSIC_ID = "" -- optional: put an audio asset id you own, e.g. "rbxassetid://123"

-- Spark milestones (each can be earned once per couple).
Config.SPARKS = {
	bridge = "Crossed the Swaying Bridge together",
	questions1 = "Lantern Path I: Getting to know you again",
	questions2 = "Lantern Path II: Going deeper",
	questions3 = "Lantern Path III: Letting each other in",
	lovemap = "Love Map: Proved you still know each other",
	gratitude = "Gratitude Pond: Shared appreciation",
	memory = "Memory Tree: Relived a favourite moment",
	dreams = "Wishing Well: Dreamed a future together",
	gaze = "Stargazing Hill: Four minutes, eyes only",
	vow = "Heart Arch: Renewed your promise",
}
Config.SPARK_ORDER = {
	"bridge", "questions1", "questions2", "questions3", "lovemap",
	"gratitude", "memory", "dreams", "gaze", "vow",
}

-- Three sets of 12, each set more intimate than the last.
-- (Adapted from Aron et al., 1997.)
Config.QUESTIONS = {
	-- Set I
	"If you could have dinner with anyone in the world, who would you choose?",
	"Would you like to be famous? In what way?",
	"Before making a phone call, do you ever rehearse what you're going to say? Why?",
	"What would a 'perfect' day look like for you?",
	"When did you last sing to yourself? To someone else?",
	"If you could live to 90 and keep either the mind or the body of a 30-year-old for the last 60 years, which would you want?",
	"Do you have a secret hunch about how you will die?",
	"Name three things you and your partner appear to have in common.",
	"For what in your life do you feel most grateful?",
	"If you could change anything about the way you were raised, what would it be?",
	"Take four minutes and tell your partner your life story in as much detail as possible.",
	"If you could wake up tomorrow having gained any one quality or ability, what would it be?",
	-- Set II
	"If a crystal ball could tell you the truth about yourself, your life, or the future, what would you want to know?",
	"Is there something you've dreamed of doing for a long time? Why haven't you done it?",
	"What is the greatest accomplishment of your life?",
	"What do you value most in a friendship?",
	"What is your most treasured memory?",
	"What is your most terrible memory?",
	"If you knew you would die in one year, would you change anything about how you live? Why?",
	"What does friendship mean to you?",
	"What roles do love and affection play in your life?",
	"Take turns sharing something you consider a positive characteristic of your partner. Share five each.",
	"How close and warm is your family? Do you feel your childhood was happier than most?",
	"How do you feel about your relationship with your mother?",
	-- Set III
	"Make three true 'we' statements each. For example: 'We are both in this room feeling...'",
	"Complete this sentence: 'I wish I had someone with whom I could share...'",
	"If you were going to become close friends with your partner all over again, what would be important for them to know?",
	"Tell your partner what you like about them - be very honest, saying things you might not say to someone you've just met.",
	"Share an embarrassing moment in your life.",
	"When did you last cry in front of another person? By yourself?",
	"Tell your partner something that you like about them already.",
	"What, if anything, is too serious to be joked about?",
	"If you were to die this evening with no chance to talk to anyone, what would you most regret not having told someone? Why haven't you told them yet?",
	"Your house catches fire. After saving your loved ones and pets, you can safely make a final dash to save any one item. What would it be? Why?",
	"Of all the people in your family, whose death would you find most disturbing? Why?",
	"Share a personal problem and ask your partner how they might handle it. Then ask them to reflect back how you seem to be feeling about it.",
}

-- Love Map prompts: answer about yourself AND guess your partner's answer.
Config.LOVE_MAP = {
	"What's my comfort food after a long day?",
	"What's one small thing that instantly makes me smile?",
	"What's my biggest worry right now?",
	"Where would I go if I could travel anywhere next month?",
	"What song takes me straight back to when we first met?",
	"What's a dream I've had since I was a kid?",
	"Who is my closest friend right now?",
	"What's my favourite way to spend a lazy Sunday?",
	"What's something I'm secretly proud of?",
	"What's the best gift I've ever received?",
}

Config.PROMPTS = {
	gratitude = {
		title = "Gratitude Pond",
		body = "Finish the sentence. Be specific - small and real beats big and vague.\n\n\"Something I appreciate about you that I don't say enough is...\"",
		placeholder = "I appreciate the way you...",
	},
	memory = {
		title = "Memory Tree",
		body = "Pick a moment you two shared that still makes you smile.\n\n\"Remember when...\"",
		placeholder = "Remember when we...",
	},
	dreams = {
		title = "Wishing Well",
		body = "Write one thing you dream of doing together in the next year. Your answers are revealed at the same time.",
		placeholder = "Someday soon, I want us to...",
	},
	vow = {
		title = "Heart Arch",
		body = "You've made it. Write a short promise to your partner - then turn to them and say it out loud.",
		placeholder = "I promise to...",
	},
}

return Config
