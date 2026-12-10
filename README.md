# Account Research Agent

Type a company name. Get a one-page pre-call account brief in about 30 seconds, written by Google Gemini.

**Live demo:** https://matthewtopel.github.io/account-research-agent/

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

When live search is available, every brief lists its **Sources**. When it is not (Gemini's free tier), the brief shows a yellow warning that it comes from the AI's built-in knowledge only, and every fact needs checking.

## How it works

- You type a company, an optional website domain, and an optional one-line "what I sell".
- The browser calls Google's Gemini API (Gemini Flash, falling back to Flash-Lite automatically if a model is busy or unavailable).
- It first asks for **Google Search grounding**, so the model can search the web before answering. Gemini's free tier does not include search, so on a free key that request is refused, and the tool automatically re-asks **without search**. That brief is clearly labeled: a yellow banner says it uses the AI's built-in knowledge only, and Sources shows "No live sources (free tier)".
- The prompt tells the model never to invent facts, numbers or people, to say "unknown" when it is not sure, and to return strict JSON. Without search, it is also told to stick to widely known facts and keep triggers general.
- The page lays the JSON out as a printable brief, shows which model wrote it, and adds copy buttons on each opener, a "Copy whole brief" button, and a print-friendly layout (Print / Save as PDF).
- **Demo mode** (no key) shows 3 saved briefs (Gusto, Toast and HubSpot). They are real Gemini output generated with a free key, so they were written without live search. Treat them as examples, not verified facts.

## Run it yourself

1. Download or clone this repo.
2. Open `index.html` in your browser. No install, no server.
3. Demo mode works right away. To research any company, get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and paste it into "Use your own free Gemini key". The key is stored only in your browser's localStorage.

## Tech

- Vanilla HTML, CSS and JavaScript. No frameworks, no build step.
- Google Gemini API, called straight from the browser: Gemini Flash / Flash-Lite with automatic fallback. Google Search grounding is used when the key's plan allows it.
- Cost: $0 on Gemini's free tier. No tracking or analytics.
