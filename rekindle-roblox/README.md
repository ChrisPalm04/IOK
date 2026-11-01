# Rekindle 💞

A two-player Roblox date night. You and your partner walk a sunset garden
together, and each station is built on a well-known idea from relationship
research. It's a game, not a fix-all. Its job is to get you two talking,
laughing and looking at each other again.

## The path

| # | Station | What you do | Why it works |
|---|---------|-------------|--------------|
| 1 | **Swaying Bridge** | Cross a wobbly rope bridge over a canyon, then stand on two pads at once to open the gate | Doing something new and a little thrilling together makes you feel closer (Aron's "self-expansion"; the suspension-bridge studies) |
| 2 | **Lantern Path** | 36 questions in three sets, each more personal than the last. Take turns answering first | Opening up a bit more each turn, and having it returned, builds closeness (Aron et al., 1997) |
| 3 | **Love Map Bench** | Answer a question about yourself, guess your partner's answer, then reveal both | Knowing your partner's inner world is a key sign of a lasting relationship (Gottman's "Love Maps") |
| 4 | **Gratitude Pond** | Write something you appreciate about your partner. It pops up on their screen and floats on the pond as a lantern | Saying specific thanks out loud strengthens the bond (Algoe, "find-remind-bind") |
| 5 | **Memory Tree** | Hang a "remember when..." memory on a glowing tree | Sharing happy nostalgia brings back the feelings from that time |
| 6 | **Wishing Well** | Each of you writes a dream for the year ahead. Both are revealed at the same time | Building shared plans and meaning together |
| 7 | **Stargazing Hill** | Sit facing each other. The camera locks on your partner's face, night falls, and a 4-minute timer runs | Holding each other's gaze for a long time is the famous last step of the 36-questions study |
| 8 | **Heart Arch** | Write a promise to each other, then say it out loud. Fireworks follow | Renewing your commitment |

Each station earns a **spark** (♥) on the meter at the top of the screen.
Collect all 10 for the finale.

## How to play

1. Install [Rojo](https://rojo.space) and its Roblox Studio plugin.
2. In this folder run `rojo serve`. In Studio, open a new **Baseplate**, then click **Connect** in the Rojo plugin.
   (Or run `rojo build -o Rekindle.rbxlx` and open that file.)
3. Publish the place. Make it private or buy a private server so it's only the two of you.
4. Join from two devices, ideally sitting **side by side on the couch**. The first two
   players to join are paired up automatically.

You can test it alone in Studio. When nobody else is in the server, every station except Stargazing Hill
works with one player.

## Notes

- All player text is filtered with `TextService` before anyone else sees it, as Roblox requires.
- No art assets are needed. The whole world is built from code in `src/server/WorldBuilder.lua`.
- For music, set `Config.MUSIC_ID` in `src/shared/Config.lua` to an audio asset you have rights to.
- Change questions, love-map prompts and station text in `src/shared/Config.lua`.

## Off-screen homework

- Ask one Lantern Path question at dinner each night this week.
- Say one specific thank-you a day.
- Plan something *new* together. Novelty is the best fuel for the spark.
