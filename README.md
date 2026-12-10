<div align="center">

# Quotable

**Paste one video idea. Get a script that Google, AI Overviews, ChatGPT and Perplexity pick up.
Then audit your channel and fix every mistake without leaving the page.**

AEO + GEO content engine for creators on YouTube, Shorts, Instagram Reels, TikTok, Facebook, X and LinkedIn.

</div>

---

## What it does

Most creators have an idea and nothing else: no script, no keywords, no data. Quotable does the rest.

| Tool | What you give it | What you get |
| --- | --- | --- |
| **Script Studio** (`/studio`) | One line: your idea. Optional: brand, website, location, your facts. | The one search query behind the idea, a timed **8-rule script**, a fact sheet to verify, 5 scored titles, an answer-first description with chapters and FAQ, tags, hashtags, thumbnail text, a pinned comment, ideas to stand out, captions repurposed for other platforms, and a publishing checklist. |
| **Script Checker** (`/checker`) | Any script or transcript. | A live score against the 8 rules (AEO and GEO sub-scores). Click any failing rule and the fix is written into your script in place. Export a clean transcript for captions. |
| **Channel Audit** (`/audit`) | Your channel or profile link. | A scored list of every mistake (captions, titles, descriptions, chapters, bio, brand, hashtags, freshness). Click an issue, get the fixed version, and **apply it straight to YouTube** or copy it. The score updates as you go. |

- **AEO** (Answer Engine Optimization): be the answer that gets picked by Google, AI Overviews, voice assistants and YouTube search.
- **GEO** (Generative Engine Optimization): get your brand named and cited inside ChatGPT, Gemini, Perplexity and Copilot answers.

## The 8 script rules

Every tool shares one playbook ([`src/lib/playbook.ts`](src/lib/playbook.ts)). This is also the order the rules appear in the script.

| # | Rule | What it means |
| - | --- | --- |
| 1 | **The question** (0–5 s) | Say the exact search question out loud in the first line, word for word. The transcript is what gets indexed. |
| 2 | **The BLUF answer** (5–20 s) | Bottom Line Up Front: one full sentence that answers completely, with the number in it. No "in this video we will". |
| 3 | **The credibility line** | One sentence on who is answering and why to trust them (E-E-A-T, spoken). |
| 4 | **Sections as questions** | Each section opens with a spoken question, then a 1–2 sentence answer, then the explanation. Lists announced first. "A vs B". |
| 5 | **Real names, exact numbers** | Name the law, the company, the city, the amount. Never "this rule" or "that amount". |
| 6 | **Sources, spoken** | Say where at least one fact comes from. Cited facts are what AI engines pull. |
| 7 | **Rapid FAQ** | Two or three real questions people type, each answered in one sentence. |
| 8 | **Recap and brand** | One-line summary, then say your brand and your website ("yourbrand dot com") out loud. |

Applies to every script: **one video answers one query**, **evergreen over viral**, **no keyword stuffing**. Reels, Shorts and TikTok keep rules **1, 2, 5 and 8** only.

## Quick start

Requires Node.js 20.9+ (Node 24 recommended).

```bash
git clone https://github.com/<you>/quotable.git
cd quotable
npm install
cp .env.example .env.local   # then add your keys (all optional)
npm run dev
```

Open http://localhost:3000.

### Get complete AI-written scripts

Click **Connect AI** (top right), paste your Anthropic API key, and press Connect. That's it. The key is checked (free, no tokens used), stored only in your browser, and sent to the app's server just to call Claude. Script Studio then writes the **complete script** for any one-line idea, plus titles, description, tags and the rest of the pack. The Script Checker and Channel Audit also get AI fixes.

Running your own copy for others? Put `ANTHROPIC_API_KEY` in `.env.local` instead, and every visitor gets AI without a key.

**No key at all?** Everything still works:
- Script Studio writes a **full-length draft** in English or Hinglish: every line in the right rule order, with `[brackets]` only for the facts you must supply (numbers, names, sources), because inventing those would be dishonest.
- The Script Checker is fully local (no AI needed to score).
- The audit has a **sample channel** and a manual profile form.

### Hinglish and Hindi

Pick **Hinglish** in Script Studio for Indian audiences: Roman-script Hindi mixed with English the way Indian creators talk ("Pune mein cloud kitchen kaise start karein?"), numbers in lakh and crore, and tags in both Hinglish and English. **हिंदी** writes Devanagari. The Script Checker understands Hinglish and Hindi too: "paanch lakh", "Teen cheezein. Pehli: …", "RBI ke hisaab se", and "Namaste doston" greetings are all recognised.

## Configuration

All variables are optional. See [`.env.example`](.env.example).

| Variable | Used for |
| --- | --- |
| `ANTHROPIC_API_KEY` | AI-written scripts and fixes (Claude) for every visitor. Or sign in with `ant auth login` for local development. Users can also connect their own key in the app. |
| `ANTHROPIC_MODEL` | Default `claude-opus-5-5`. |
| `ANTHROPIC_EFFORT` | `low` · `medium` (default) · `high` · `xhigh` · `max`. |
| `QUOTABLE_FALLBACKS` | Set to `off` to disable server-side refusal fallbacks (on by default). |
| `QUOTABLE_RATE_LIMIT_PER_HOUR` | Per-IP limit on AI routes (default 60). |
| `YOUTUBE_API_KEY` | Read any public YouTube channel and its recent videos in the audit. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `APP_URL` | Optional **Apply to YouTube**: publish fixes from the audit. |

### YouTube Data API key (audit)

1. Open the [Google Cloud Console](https://console.cloud.google.com/), create a project.
2. **APIs & Services → Library →** enable **YouTube Data API v3**.
3. **Credentials → Create credentials → API key**. Put it in `YOUTUBE_API_KEY`.

One audit uses about 3 to 5 quota units (about 100 for `/c/custom` links). The free daily quota is 10,000.

### Apply to YouTube (optional)

1. In the same project: **OAuth consent screen** → External → add the scope `.../auth/youtube.force-ssl` and yourself as a test user.
2. **Credentials → Create OAuth client ID → Web application.** Authorized redirect URI: `http://localhost:3000/api/youtube/callback` (and your production URL).
3. Fill `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` and a random 32+ character `SESSION_SECRET`.
4. In the audit, press **Connect YouTube**. Titles, descriptions, tags, channel description, keywords, country and language fixes then publish with **Apply to YouTube**.

Tokens are kept in an AES-256-GCM encrypted, httpOnly cookie. There's no database. Fixes only apply to videos owned by the connected channel, and nothing changes until you press Apply.

## How it works

```
src/
├─ app/
│  ├─ page.tsx               Landing page (FAQPage JSON-LD included)
│  ├─ studio/ checker/ audit/ playbook/
│  └─ api/
│     ├─ generate/           Idea → content pack (streams NDJSON progress)
│     ├─ fix/                One issue → fixed text (AI or template)
│     ├─ audit/              Link → channel snapshot (YouTube API / public page)
│     ├─ status/             Which integrations are configured
│     ├─ ai/verify/          Checks a user's own key (free Models call)
│     └─ youtube/            OAuth (auth, callback, disconnect) + apply
├─ lib/
│  ├─ playbook.ts            The 8 rules: single source of truth
│  ├─ prompts.ts             System prompts built from the playbook
│  ├─ ai.ts                  Claude API: streamed structured output (Zod schema)
│  ├─ schema.ts              Request / content-pack / fix schemas
│  ├─ lint.ts                Deterministic 8-rule script checker
│  ├─ assemble.ts            Timings, YouTube chapters, description, Markdown export
│  ├─ ai-key.ts              The user's own key (browser only)
│  ├─ demo.ts, demo-fix.ts   Draft mode without a key (English + Hinglish)
│  └─ audit/                 detect, youtube, public-meta, rules, apply, sample
└─ components/               UI (studio, checker, audit, landing)
```

- **Generation** uses the Claude API with a JSON schema (structured outputs), streamed so the UI shows real progress (strategy → script → fact sheet → packaging → metadata → distribution). Timings and chapters are computed from spoken word counts (150 wpm), not guessed by the model.
- **Honesty guardrails**: the model must never invent statistics, credentials or sources. Every number goes into a fact sheet marked *from your notes*, *well established* or *verify before recording*. Missing credentials become `[placeholders]`.
- **Script checker** is pure TypeScript heuristics (question timing, BLUF with a number, credibility phrases, question-led sections, vague words, spoken sources, Q&A pairs, brand and spoken domain at the end, stuffing, hype). It runs on every keystroke and is unit tested.
- **Audit scoring**: each rule costs its severity points (critical 25, high 12, medium 6, low 3) times the share of items that fail it. The score updates live when you save or apply a fix.

## Scripts

```bash
npm run dev        # start locally
npm run check      # typecheck + lint + tests
npm test           # vitest
npm run build      # production build
```

## Deploying

Works on any Node host. On Vercel: import the repo, add the env vars, deploy. AI routes set `maxDuration` (up to 300 s for generation). If you deploy publicly with your own API key, put authentication in front of `/api/generate` and `/api/fix`. The built-in limiter is per instance and in memory.

## Customize

- Change the rules: edit [`src/lib/playbook.ts`](src/lib/playbook.ts). The prompts, the checker's rule text and the audit all read from it.
- Change the writing style: edit [`src/lib/prompts.ts`](src/lib/prompts.ts).
- Add a platform or format: [`src/lib/platforms.ts`](src/lib/platforms.ts).
- Brand colors: tokens at the top of [`src/app/globals.css`](src/app/globals.css).

## Roadmap ideas

- Upload a corrected caption track to YouTube from the Script Checker
- Instagram / Facebook Graph API connect for business accounts
- Saved projects and topic clusters (the "follow-up questions" backlog)
- Multi-language UI

## License

[MIT](LICENSE) © Quotable. Platform names and logos belong to their owners. Platform icons in this app are simple line glyphs, not official logos.
