# NCA: No Correct Answers

A quiz where you can't be wrong, only predictable. Each puzzle has eight questions, and you get 30 seconds for each. The fewer people who would give your answer, the better your medal.

Gemini Flash-Lite writes the questions, estimates how 1,000 people would answer them, and judges what you type. The crowd is an AI estimate, not a survey of real people.

## How it plays

Your answer falls down a board of medals until it reaches the number of people who would say the same.

| Medal | Meaning | People out of 1,000 |
|---|---|---|
| Bronze | Very popular | 200 or more |
| Silver | Solidly popular | 100–199 |
| Gold | Fairly rare | 40–99 |
| Platinum | Rare | 10–39 |
| Diamond | Entirely rare | Under 10 |

A pie chart then shows how many people gave each answer, with percentages.

- **Answers have to make sense.** "Ostrich" for "What can you bring to school?" is turned down, and you can try again in the time you have left. The clock pauses while an answer is judged.
- **Specific answers count under broader ones.** If "Money" is a listed answer, "coins" counts as "Money".
- **Running out of time:** whatever you've typed is submitted. If it doesn't fit the question, it appears in the pie chart but wins no medal.
- **Questions don't come back.** The server remembers every question it has asked and rejects repeats and close rewordings.

## Run it

You need [Node.js](https://nodejs.org) 22.9 or later. There are no packages to install.

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and put your key after `GEMINI_API_KEY=`.
3. Run `npm start` and open http://localhost:3000.

To start the game and open it in Chrome in one step, run `npm run play`, or double-click `play.cmd` on Windows.

### Without a key

`npm run demo` runs the game at http://localhost:3001 with 40 built-in questions and no AI. That is five puzzles before questions repeat, and its judging is only a rough stand-in.

## Settings

These go in `.env`:

| Setting | Default | What it does |
|---|---|---|
| `GEMINI_API_KEY` | none | Your Gemini key. Required, except for the demo. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | The Gemini model to use. |
| `PORT` | `3000` | The port the game runs on. |
| `HOST` | `127.0.0.1` | The address it listens on. By default, only your own computer can reach it. |

Asked questions are saved in `data/asked.json`. To allow old questions again, stop the game and delete that file.

## Before putting it online

The game has no accounts and no limit on how often people can play, and every puzzle and nearly every answer uses your Gemini key. Add rate limiting first. Games in progress are kept in memory, so restarting the server ends them.

Gemini's free tier also limits requests per minute. If you hit the limit, the game stops the clock and offers a "Try again" button.

## Where things are

| File | What it does |
|---|---|
| `server.js` | Web server and API |
| `game.js` | Puzzles, judging, and the instructions given to Gemini |
| `gemini.js` | Calls to the Gemini API |
| `history.js` | Remembers asked questions and blocks repeats |
| `public/tiers.js` | Medal cut-offs |
| `public/app.js`, `public/style.css` | The game screen |
| `scripts/demo.js` | The demo's questions and stand-in for Gemini |
| `scripts/play.js` | Starts the game and opens Chrome |
