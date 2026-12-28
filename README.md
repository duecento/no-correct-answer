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
- **Questions don't come back.** The server remembers what each IP address has been asked and rejects repeats and close rewordings. Different IP addresses can get the same questions.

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
| `NCA_SECRET` | the Gemini key | Encrypts games in progress and scrambles IP addresses. Required on Vercel. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | none | Store question history in Supabase instead of on disk. Required on Vercel. |

On your own computer, asked questions are saved in `data/local/asked.json`. Anyone else who connects gets their own folder in `data`. To allow old questions again, stop the game and delete that file.

## Deploy to Vercel

The files in `api` run as Vercel functions, so the keys and the hidden survey answers never reach the browser in readable form. Vercel functions can't keep files, so question history goes in a Supabase table called `nca_history`, with one row per IP address.

1. Run [`supabase/0001_nca_history.sql`](supabase/0001_nca_history.sql) once in your Supabase project's SQL editor. It adds one table and touches nothing else, so it can share a project with another app.
2. Import this repository in Vercel. The settings are already in `vercel.json`.
3. Add these environment variables to the Vercel project, then deploy:
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (a secret key: never give it a name starting with `NEXT_PUBLIC_`)
   - `NCA_SECRET`: any long random text. Changing it later makes every player look new.

If something is missing, the game's start screen says what.

### Good to know

- **IP addresses aren't stored.** Each one is turned into a scrambled ID first. People on the same network share a history, and someone whose address changes starts a new one.
- **There's a brake on use:** 12 puzzles per 10 minutes and 150 answers per 5 minutes for each IP address. Each running function keeps its own count, so it isn't a hard limit. For that, add a rate limit rule in Vercel's Firewall.
- **Gemini's free tier limits requests per minute across all players.** If the limit is hit, the game stops the clock and offers a "Try again" button.

## Where things are

| File | What it does |
|---|---|
| `api/` | The API: starting a puzzle, judging an answer, setup status |
| `lib/game.js` | Puzzles, judging, and the instructions given to Gemini |
| `lib/gemini.js` | Calls to the Gemini API |
| `lib/history.js` | Blocks questions a player has already had |
| `lib/storage.js` | Saves history in Supabase or on disk |
| `lib/player.js` | Turns an IP address into a player ID |
| `lib/seal.js` | Encrypts the game data the browser carries |
| `server.js` | Runs the game on your own computer |
| `public/tiers.js` | Medal cut-offs |
| `public/app.js`, `public/style.css` | The game screen |
| `scripts/demo.js` | The demo's questions and stand-in for Gemini |
| `scripts/play.js` | Starts the game and opens Chrome |
