# Account Research Agent

Type a company name. Get a one-page pre-call account brief in about 30 seconds, built from live Google Search results.

Live demo: (link added at publish)

![screenshot](screenshot.png)

## Why I built this

Good SDRs research an account before they call, but doing it well takes 15 minutes or more per account, and most reps skip it when they have 60 dials to make. The result is generic openers that get hung up on. I wanted a tool that does the first pass of that research for me, shows exactly where the facts came from, and tells me what to double-check before I trust it. It does not replace thinking on the call; it gets me to the call prepared.

## The sales thinking behind it

The brief follows the order a rep actually uses it in:

1. **Company snapshot**: what they sell, who they sell to, size and stage, HQ. Enough to not sound clueless.
2. **Recent triggers**: news or changes, each with *why it matters for outreach*. A trigger is a reason to call now.
3. **Likely pains**: tied to what I sell, so the call is about their problem, not my product.
4. **Who to target**: 3-4 job titles and why each one cares (titles only, no named people).
5. **3 cold openers**: each one under 40 words and built on one specific fact, so it is clearly not a template.
6. **5 discovery questions**: open-ended, to get them talking about the pain.
7. **Likely objections + short responses**: so the first "not interested" is not the end of the call.
8. **Confidence / verify these facts**: what the AI is unsure about. AI research is a first draft, not the truth.

Every live brief lists its **Sources**. If Google Search returns nothing, the brief says so in red: "No live sources returned: verify before using."

## How it works

- You type a company, an optional website domain, and an optional one-line "what I sell".
- The browser calls Google's Gemini API with the **Google Search grounding** tool turned on, so the model searches the web before answering.
- The prompt tells the model never to invent facts, numbers or people, to say "unknown" when it is not sure, and to return strict JSON.
- The page parses that JSON and lays it out as a printable one-page brief, with copy buttons on each opener, a "Copy whole brief" button, and a print-friendly layout (Print / Save as PDF).
- **Demo mode** (no key) shows 3 saved example briefs: Gusto, Toast and HubSpot.

## Run it yourself

1. Download or clone this repo.
2. Open `index.html` in your browser. No install, no server.
3. Demo mode works right away. For live research, get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and paste it into "Use your own free Gemini key". The key is stored only in your browser's localStorage.

## Tech

- Vanilla HTML, CSS and JavaScript. No frameworks, no build step.
- Google Gemini API (`gemini-2.5-flash`) with Google Search grounding, called straight from the browser.
- Cost: $0 on Gemini's free tier. No tracking or analytics.
