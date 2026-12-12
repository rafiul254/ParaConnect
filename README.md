<div align="center">

<img src="public/brand/logo-mark-512.png" alt="ParaConnect logo" width="120" />

# ParaConnect

**A hyperlocal web app where a Bangladeshi *para* (neighbourhood) reports problems, keeps its area clean, helps its people and stays safe — together.**

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-36_passing-0F5C45)
![Languages](https://img.shields.io/badge/UI-বাংলা_%2B_English-F28C28)

[Live demo](https://paraconnect-1.vercel.app/) · [Demo video](https://youtu.be/-_-as8b1ACc) · [Run locally](#getting-started)

*Built for the TechArenaX Vibe Coding Challenge — Season 01 · Theme 02: Connect Communities*

</div>

---

## The problem

In many Bangladeshi neighbourhoods, a broken road, a clogged drain, a dead streetlight or a dengue hotspot is noticed by everyone and reported by no one. Complaints are vague and informal, so they are ignored. Neighbours rarely know each other, so an elderly person living alone or a family hit by waterlogging has nobody checking in on them.

## The solution

ParaConnect puts the whole para on one shared board:

- **Report** a problem with a photo and a map pin and get a ready-to-send formal complaint letter in Bangla and English.
- **Track** every report from *reported* to *resolved*; neighbours back it with "Me too" instead of filing duplicates.
- **Clean** the para together: pickup schedule, waste guide, clean-up drives, a swap & share corner.
- **Help** each other: blood, medicine, tutoring, transport — and earn helper points.
- **Stay safe**: danger alerts on a map, an "I'm OK" button, and a buddy check-in checklist that escalates when a vulnerable neighbour cannot be reached.

**Who it is for:** residents (including elderly and vulnerable neighbours and their families), and a para moderator who coordinates.

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/01-landing.jpg" alt="Landing page" /><br /><sub><b>Landing</b> — one-click Bangla / English switch</sub></td>
    <td><img src="docs/screenshots/02-home.jpg" alt="Home dashboard" /><br /><sub><b>Home</b> — alerts, quick actions, para impact</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/04-issue-detail.jpg" alt="Issue detail" /><br /><sub><b>Issue detail</b> — status timeline, comments, complaint letter</sub></td>
    <td><img src="docs/screenshots/05-safety.jpg" alt="Safety page" /><br /><sub><b>Safety</b> — alerts and check-on-neighbours flow</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-parabondhu.jpg" alt="ParaBondhu assistant" /><br /><sub><b>ParaBondhu</b> — the helping assistant</sub></td>
    <td><img src="docs/screenshots/07-moderator.jpg" alt="Moderator dashboard" /><br /><sub><b>Moderator dashboard</b> — statistics and emergency simulation</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/08-mobile-bangla.jpg" alt="Mobile view in Bangla" width="260" /><br /><sub><b>Mobile, in Bangla</b></sub></p>

## Features

| Area | What you can do |
|---|---|
| **Civic services** | Report with photo, map pin and category · duplicate hint · "Me too" votes · comments · status timeline · formal complaint letter (copy or print as PDF) |
| **Green para** | Waste pickup schedule · waste guide · clean-up drives with RSVP · swap & share · impact counters |
| **Community help** | Help requests and offers · notices · helper points and leaderboard |
| **Safety** | Danger alerts with radius on a map · "I'm safe" confirmations (live count) · "I'm OK" button · buddy check-in checklist with escalation · emergency resources |
| **ParaBondhu & digest** | Chat assistant for complaint offices, pickup times and open issues · weekly para digest · waste guide |
| **Moderator** | Change issue status · post notices · edit pickup schedule · statistics · emergency simulation |
| **Accessibility** | Bangla and English everywhere (including numbers) · elderly-friendly mode · skip link · visible focus · reduced-motion support |

Changes show up live across browser tabs, so a check-in made in one window appears in another without a reload.

## How it works

```mermaid
flowchart LR
  UI["Browser UI<br/>(Next.js, React)"] --> Store["App store<br/>(localStorage)"]
  UI -->|photo / question| API["/api/ai"]
  API -->|1st choice| Groq
  API -->|backup| Gemini
  API -->|no key or failure| Builtin["Built-in keyword assistant"]
```

Every AI reply is validated against a schema before it is used. If a provider is missing, slow or returns something unusable, the next one is tried, and finally the built-in assistant answers, so the app never breaks. The report screen tells the user which kind of suggestion they are looking at.

## Tech stack

| | |
|---|---|
| Framework | Next.js 14 (App Router), React 18, TypeScript (strict, no unused code) |
| Styling | Tailwind CSS with a custom emerald / tangerine palette |
| Map | Leaflet with OpenStreetMap tiles |
| Validation | zod |
| AI (optional) | Groq (primary), Google Gemini (backup) |
| Tests | Vitest — 36 tests |

## Getting started

```bash
git clone https://github.com/rafiul254/paraconnect.git
cd paraconnect
npm install
npm run dev          # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm test` | Run the unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run build` | Production build |

**Demo accounts** (password `ParaConnect#2026`)

| Role | Email |
|---|---|
| Resident | `resident@demo.paraconnect` |
| Moderator | `moderator@demo.paraconnect` |
| Buddy | `buddy@demo.paraconnect` |

You can also create your own account on the login page. Invite code for the demo para: `ADARSHA2026`.

### Optional: live AI

The app works without any key. To switch on live AI, copy `.env.example` to `.env.local`:

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY`, `GROQ_MODEL` | Primary provider; use a vision-capable model (default `qwen/qwen3.8-27b`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Backup provider (default `gemini-3.8-flash`) |

Model IDs are retired often, so they are configurable rather than hard-coded.

## Project structure

```
app/          routes, layouts and the AI API route (app/api/ai)
components/   shared UI, map and language switch
features/     issue card and the ParaBondhu chat
lib/          types, i18n dictionary, demo data, store, AI helpers, utilities
tests/        unit tests: AI helpers and API route, i18n completeness, demo data, auth
docs/         README screenshots
public/       brand assets and sample photos
```

## Quality

- **Strict TypeScript** with `noUnusedLocals` and `noUnusedParameters`, so dead code fails the build.
- **Tests** cover the AI provider fallback chain, schema validation, the language dictionaries (no Bangla in English strings and no stray English in Bangla ones), the bilingual demo data and sign-up validation.
- **Safe by default:** model replies are validated, user text is escaped in map popups, and no API key ever reaches the browser.

## Honest limitations

- **No database.** Data and accounts live in the browser's `localStorage`, so every browser has its own copy of the demo data (tabs in the same browser stay in sync). Passwords are hashed in the browser, which is fine for a demo but not real authentication. There is no Google sign-in.
- **Planned next:** a hosted backend (Supabase with Postgres, Auth and row-level security) so data is shared between devices.
- Text a resident types is shown in the language it was written in; it is not machine-translated.
- Without an AI key the assistant is keyword-based and does not look at the photo.
- Map tiles come from OpenStreetMap and need an internet connection.
- All people, places and statistics in the demo are made-up sample data.

<details>
<summary><b>How this maps to the competition</b></summary>

| Criterion | Where to look |
|---|---|
| Problem solving & relevance | Three categories of *Connect Communities* in one app: issue reporting, green para, help and safety |
| Functionality & completeness | End-to-end flows for every module, live alert confirmations, moderator tools, AI fallback chain |
| UI/UX & accessibility | Bilingual one-click switch, elderly mode, keyboard focus, skip link, reduced motion |
| Innovation & creativity | Check-on-neighbours with escalation, photo-to-complaint letter, ParaBondhu assistant |
| Code quality & maintainability | Strict TypeScript, small modules, schema-validated AI, 36 tests |

</details>

---

<div align="center">

### Credits

| 🗺️ Maps | 🎨 Icons | 🔤 Fonts |
|:---:|:---:|:---:|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors<br /><sub>ODbL</sub> | [Lucide](https://lucide.dev)<br /><sub>ISC</sub> | Hind Siliguri · Fraunces · Noto Serif Bengali<br /><sub>SIL OFL</sub> |

<br />

<img src="public/brand/logo-mark.png" alt="ParaConnect" width="64" />

### Built for the para, with care

**Rafiul Islam**
<br />
<sub>Solo entry · TechArenaX Vibe Coding Challenge — Season 01</sub>

[![GitHub](https://img.shields.io/badge/GitHub-rafiul254-181717?style=for-the-badge&logo=github)](https://github.com/rafiul254)

<sub>If ParaConnect helped you see how a neighbourhood can work together, a ⭐ on the repo is very welcome.</sub>

<br />

**Made in Bangladesh 🇧🇩**

</div>
