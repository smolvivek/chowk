<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/mentat-research-dark.svg">
    <img src="docs/brand/mentat-research.svg" alt="Mentat Research" height="46">
  </picture>
</p>

<h3 align="center">Rehearse India's response before you book the media.</h3>

<p align="center">
  Simulated audiences for 34 Indian states and union territories, built from public survey data.<br>
  Free, open source and runs on your own computer.
</p>

<p align="center">
  <a href="https://mentat-research.vercel.app/">Website</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#how-to-use-it">How to use it</a> &nbsp;·&nbsp;
  <a href="#how-big-can-the-crowd-be">Cost and size</a> &nbsp;·&nbsp;
  <a href="#how-it-works">Method</a> &nbsp;·&nbsp;
  <a href="#known-limits">Limits</a>
</p>

<p align="center">
  <a href="https://github.com/smolvivek/mentat-research/actions/workflows/tests.yml"><img alt="tests" src="https://github.com/smolvivek/mentat-research/actions/workflows/tests.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="licence" src="https://img.shields.io/badge/licence-Apache--2.0-2b6767"></a>
  <img alt="python" src="https://img.shields.io/badge/python-3.11-2b6767">
  <img alt="states" src="https://img.shields.io/badge/states%20and%20UTs-34-2b6767">
</p>

![The New run screen](docs/screenshots/new-run.png)

## What Mentat Research is

Mentat Research lets a brand, an agency or a
communications team watch a simulated crowd react to a campaign before it goes public.

You post your ad, script or statement into an X-like feed. A simulated crowd from the Indian states
you pick, up to 100,000 accounts, scrolls past it, likes it, shares it, jokes about it or argues. You
answer as the brand, run another round and read a plain-English report that says who reacted, who
stayed silent and what travelled from one state to another.

Every simulated person is built from published survey figures for their state (internet use, phone
ownership, schooling, household spending, how many people live in towns), and every fact on a person
shows where it came from.

> [!IMPORTANT]
> This is a rehearsal, **not a forecast**. No real person says anything here. It has had only a few
> runs with a real language model (Sarvam), and no result has been compared with how real people
> reacted. It does not score ads and does not replace research.

| | |
|---|---|
| **Who it is for** | Brand teams, agency strategists and creatives, and comms and PR teams working on Indian audiences |
| **What you give it** | An ad, script or post, and optionally a brief or document |
| **What you get** | A live feed of simulated reactions, a plain-English report by state, and an account-level view of every fact used |
| **Crowd size** | 1,000 to 100,000 simulated accounts. The default is 1,000 |
| **Coverage** | 34 of 36 states and union territories (see [Coverage](#adding-a-state)) |
| **Voices** | Sarvam, Claude, OpenAI or any compatible server, including one on your own computer. Or none (demo mode) |
| **Where it runs** | On your computer. There is no account and no hosted service. Campaign text only leaves your computer to reach the model you choose |
| **Cost** | Free software. Demo mode costs nothing. With a model, 1,000 people for 3 rounds is roughly 180 model calls, about Rs 6 at Sarvam's introductory price |

## Quick start

You need [Python 3.11](https://www.python.org/downloads/release/python-3119/), [Git](https://git-scm.com/downloads),
about 6 GB of free disk (the engine pulls in PyTorch) and a terminal.

Mac or Linux:

```bash
git clone https://github.com/smolvivek/mentat-research.git
cd mentat-research
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m mentat
```

Windows (PowerShell):

```powershell
git clone https://github.com/smolvivek/mentat-research.git
cd mentat-research
py -3.11 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m mentat
```

When it says **Mentat Research is running**, open http://127.0.0.1:8765 in your browser. Keep the terminal open
while you use it, and press Ctrl+C to stop. To start it again later, run `cd mentat-research` and then the last
command above.

**Or with Docker:** `docker compose up --build`, then open http://localhost:8765. Your `.env`
is read if it exists, and runs are saved in `./runs`. The port is published to your own computer
only, because there is no sign-in. The compose file passes `docker compose config`, and the command the
image runs (`python -m mentat --host 0.0.0.0 --port 8765`) starts the app and serves it. The image itself has
**not been built end to end**: the author's environment could not reach Docker Hub to pull the Python base image.
If the build fails for you, please open an issue.

Without settings it starts in **demo mode**: actions are dice rolls and the text is obvious
placeholder. It shows how the screens work. It tells you nothing about your ad.

### Connect a model

Copy `.env.example` to `.env`, fill it in and restart.

| Voices | Settings |
|---|---|
| Sarvam (Indian languages) | `MENTAT_PROVIDER=sarvam`, `MENTAT_API_KEY=...` |
| Claude | `MENTAT_PROVIDER=anthropic`, `MENTAT_API_KEY=...`, optional `MENTAT_MODEL` |
| OpenAI or a compatible service | `MENTAT_PROVIDER=openai`, `MENTAT_API_KEY=...`, `MENTAT_MODEL=...` |
| A model on your computer (Ollama) | `MENTAT_PROVIDER=openai`, `MENTAT_MODEL=...`, `MENTAT_BASE_URL=http://localhost:11434/v1` |

Your campaign text goes to the provider you choose. Do not paste confidential client work
unless you are allowed to send it there. The `MENTAT_` prefix is the old project name and is kept so that
existing `.env` files keep working.

## How to use it

The app has five screens along the top: **New run**, **Feed**, **Report**, **Past runs** and **People and data**.
A first run takes a few minutes.

There is also a **live screen**. It opens by itself when you start a run with at least one round: a map of India with one square per
person, reactions arriving as the model answers, and the result at the end. You can replay any saved run from
**Past runs** with **Watch**. For crowds over 2,000 the map shows an even sample.

![The live screen, in demo mode](docs/screenshots/live.png)

### 1. Set up a run on New run

| Field | What to put in it |
|---|---|
| **Brand name** | Your brand (up to 60 characters). The brand's own posts appear under this name |
| **The ad, script or post** | Write it the way people would see it, up to 4,000 characters. For a film, describe what happens and the lines |
| **Brief** (optional) | Paste a brief, load a `.txt`, `.md`, `.pdf` or `.docx`, or read a web page, then click **Read the brief**. Needs a connected model. See [What it can do](#what-it-can-do) |
| **States** | Tick any of the 34. Tamil Nadu, Maharashtra and Uttar Pradesh are ticked to begin with. The crowd is shared equally between the states you tick; the report's total weights each state by its online population |
| **How many people** | The default is 1,000, a quick look. Presets: 1,000, 10,000, 30,000, 100,000 |
| **How people see it** | A social media post, or a TV/video, print or audio ad. Pick the real one, or a film is read as a literal post |
| **Target audience** (optional) | Who the ad is aimed at, and what share of the crowd is that audience. The report compares them with everyone else. The share is your choice, not data |
| **Paid reach** | The share of people the ad is pushed to, on top of whatever reaches them through the feed |
| **Language of replies** | Plain English, or however each person would type |
| **Rounds to run first** | From 0 to 60. A round is one pass in which online accounts see their feeds and act |
| **More settings** | People voiced per model call (1 to 25), the seed (same seed, same crowd), leanings on or off, and the second independent copy |

The line under the form estimates the model calls and the time. Click **Run the rehearsal**. You go to the
live screen and watch the first rounds play out. With 0 rounds you land on the Feed. **Stop** halts a run part way; answers already in are kept.

### 2. Read the Feed

The Feed shows your ad with the replies, reposts, quotes and likes under it, the brand's own posts, the
busiest posts and the newest. The heading says which round you are on and how many posts exist so far.
Click an account's name to open it.

### 3. Answer as the brand and run another round

- **Brand desk.** Write what the brand says and choose **Post statement**, **Apologise**, **Joke back**,
  **Pull the ad** or **Stay quiet**. Nothing happens until the next round runs.
- **World event.** Add a rival move, a news item or a creator's post, choose what share of people see it,
  and click **Add the event**. A new labelled account posts it.
- **Next round**, **Run 3 rounds** or **Run 10 rounds** plays the crowd's response. One click can run up to
  60 rounds in total.

### 4. Read the Report

The Report says in plain English how many simulated people saw something, reacted or stayed silent, state
by state, which posts drew the most, what crossed from one state to another, and what happened around each
brand move. It also calls out the rounds where reactions moved a lot.

- **Ask the report** a question, such as why one state turned negative. The answer cites the numbered
  reactions behind it, and citations to anything not shown are removed. Needs a connected model.
- **Download report** saves it as Markdown. **Download all data** saves everything as JSON.
- If you ticked the second independent copy, the report says state by state whether the two agree.

### 5. Check the people on People and data

**People and data** lists every account with its state, gender, age, town or village and online habit.
Open any account to see each of its facts tagged as a published figure, a synthetic dataset value, an
assumption, a community note or a scripted role, with a link where there is one. You can **interview** an
account and ask why it reacted; the answer is built only from that account's facts and what it saw, and is
labelled simulated.

![Every fact on a persona shows its source](docs/screenshots/person-sources.png)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/feed.png" alt="The Feed after three rounds, with the Brand desk and World event panels on the right"></td>
    <td width="50%"><img src="docs/screenshots/report.png" alt="The Report, with a plain-English summary and a count for each state"></td>
  </tr>
  <tr>
    <td align="center"><sub>The Feed, with the Brand desk</sub></td>
    <td align="center"><sub>The Report</sub></td>
  </tr>
</table>

Runs are saved under `runs/`. Starting a new run replaces the one on screen. **Past runs** opens any earlier
report and compares two side by side: run an ad, change only the ad, run again, then tick both. Saved runs cannot
be continued. The New run form, including a pasted brief, is remembered in your browser until you click
**Clear the form**.

## What it can do

- **Watch a crowd, not a single verdict.** Who reacts, who stays silent, what travels from one
  state to another.
- **Answer as the brand.** Reply, post a statement, apologise, joke back, pull the ad or stay
  quiet, then see the next round.
- **Start from your brief.** Paste or load a brief (any format of writing; there is no template).
  The model lists the category, audience, rival brands, claims and likely sore points, each
  with the exact words it relied on. Anything whose words are not in the brief is dropped, you
  edit the list, and the rival, fact-checker and outrage accounts use it.
- **Bring a real document.** Load a `.txt`, `.md`, `.pdf` (text, not scans) or `.docx`, or read a
  public web page or PDF. A long document is read in pieces (up to 12 pieces of about 6,000
  characters from the start; the screen says how much was read). Web addresses that point at your
  own computer or a private network are refused.
- **Map who and what it is about.** The model lists the brands, people, places, events and
  connections in the document. Every item needs words copied from the text, or it is dropped.
  You remove what does not belong, and the connections go into the model prompts.
- **Map the tensions.** Once the lists are confirmed, the model links a rival to a claim it
  disputes, a rival to a sore point it could use, and a sore point to a claim it weakens. Each
  link needs words from the brief or it is dropped; you can remove any. The links go into the
  model prompts and the rival, fact-checker and outrage accounts.
- **Ask the report.** Ask a question about a finished run. The model sees the report's counts and
  up to 40 written reactions picked for the question, and must cite them by number. Citations to
  anything not shown are removed, and the cited reactions are listed under the answer.
- **Step in during a run.** Add a rival move, a news item or a creator's post, and choose what
  share of people see it. It is posted by a new labelled account and shown in the report.
- **Accounts remember.** Each account is reminded of its last three actions in later rounds. This
  is written by the program from what happened. It adds no model calls.
- **Check what repeats.** Tick "Also run a second, independent copy" and every round and brand
  move is repeated on different people drawn from the same data. The report says, state by
  state, whether the two agree. It doubles the cost, and agreeing does not mean either copy
  matches real people.
- **Interview anyone.** Open any simulated account and ask why it reacted. The answer is built
  only from that account's facts, what it did and the posts it saw, and is labelled simulated.
- **Read the turning points.** The report calls out rounds where reactions or the negative
  share moved a lot. It reads these off the counts and infers nothing.
- **Check every persona fact.** Each one is tagged as a published figure, a synthetic dataset
  value, an assumption, a community note or a scripted role, with a link where there is one.
- **Use the model you want.** Sarvam, Claude, OpenAI or any compatible server, including one on
  your own computer. Or none, to try the machinery.

![Every fact on a persona shows its source](docs/screenshots/person-sources.png)

## How big can the crowd be?

The default is 1,000. Every account has its own facts, follows, feed and choice. To keep the
bill sane, one model call voices 10 of them (you can set 1 to 25).

**Engine only**, measured in demo mode (no model) on a 2-core machine with 8 GB of memory:

| Crowd | Setting up | One round (rounds 1 to 3) | Peak memory | Run database after 3 rounds |
|---:|---:|---:|---:|---:|
| 1,000 | under 1 s | under 1 s | 0.9 GB | 1 MB |
| 10,000 | 1 s | 1 to 2 s | 1.0 GB | 13 MB |
| 100,000 | 11 s | 15 to 32 s | 1.6 GB | 130 MB |

**With a model**, the model is the slow and costly part. These are **estimates** for 3 rounds
at 10 people per call, fitted to prompts measured in dry runs. The price and speed columns use
Sarvam's [introductory price](https://docs.sarvam.ai/api/pricing.md) (before GST) and
[pay-as-you-go limit](https://docs.sarvam.ai/api/ratelimits.md) of 60 calls a minute, as read
on 6 December 2026.

| Crowd | Model calls | Tokens in / out | Rough cost | At least |
|---:|---:|---:|---:|---:|
| 1,000 | 180 | 0.4M / 0.1M | Rs 6 | 3 minutes |
| 10,000 | 1,700 | 3.8M / 0.7M | Rs 55 | 29 minutes |
| 30,000 | 5,200 | 11M / 2M | Rs 165 | 1.5 hours |
| 100,000 | 17,300 | 38M / 6.7M | Rs 547 | 5 hours |

**Long runs.** One click can run up to 60 rounds. Measured in demo mode at 10,000 people, engine
only: 40 rounds took 0.9 s for round 1, 2.9 s for round 10, 3.8 s for round 20, 6.4 s for round
30 and 9.1 s for round 40 (rounds slow down as posts pile up), with 13,868 posts and 1.3 GB peak
memory. With a model, each round costs what the table above says, and memory lines (what each
account did earlier) make later prompts longer, which the estimate includes.

A bigger crowd is **not** more accuracy. One model voices everyone. And without the optional
persona dataset there are only so many combinations of facts:

| Crowd | Different fact sheets |
|---:|---:|
| 1,000 | 934 |
| 10,000 | 5,717 |
| 100,000 | 14,336 |

The app shows this number for every run. For other plans, set `MENTAT_CALLS_PER_MINUTE` and
`MENTAT_PARALLEL_CALLS`. A run can be stopped part way; answers already in are kept.

## How it works

```mermaid
flowchart LR
    D["Published state figures<br/>+ optional synthetic personas<br/>+ community notes"] --> P["People<br/>each fact tagged with its source"]
    P --> O["OASIS platform<br/>accounts, follows, feeds"]
    A["Your ad"] --> O
    O -->|"who is online, what they see"| M["Language model<br/>one choice per account"]
    M -->|"checked, then acted on"| O
    B["Brand desk"] --> O
    O --> R["Plain-English report"]
```

1. **People.** They stand for people who have used the internet. The gender and town/village
   mix follows NFHS-6 (2023-24) internet use, weighted by the 2011 Census urban share. A few
   scripted accounts (meme page, reporter, nitpicker, brand fan, rival fan, outrage account)
   stir the feed and are counted separately.
2. **Feed.** [OASIS](https://github.com/camel-ai/oasis) holds accounts, follows, posts,
   reposts, quotes, replies and likes, and picks what each account sees. Paid reach also pushes
   your ad to a share of people.
3. **Voices.** The model gets each online account's facts and feed and picks one action,
   including doing nothing. Answers that are unusable are counted, not acted on.
4. **Report.** Counts by state, silence, reactions that cross states, what drew the most, and
   what happened around each brand move. With a real model you can also ask for a themes summary.

Each run is saved under `runs/`.

## Where persona facts come from

| Tag | Meaning |
|---|---|
| published figure | Drawn in proportion to a published number, with source and period |
| synthetic dataset | Copied from an NVIDIA Nemotron synthetic persona (only if you download it) |
| assumed | Our choice, with no data behind it |
| community note | Contributed and attributed |
| scripted role | An account type we wrote |

Published figures are in [`data/state_facts.csv`](data/state_facts.csv), one link per row, with
sources in [`data/sources.csv`](data/sources.csv).

### Adding a state

The states it can simulate are listed once, in [`data/states.csv`](data/states.csv) (name,
two-letter code, main language, and whether a new run starts with it). The engine, the persona builder, the persona download script and the
tests all read that file. To add a state, add its row there and its published figures to
`data/state_facts.csv`; a test fails if a listed state is missing any of the figures it needs. The
website's state-by-state chart reads the same figures.

**Coverage today: 34 of 36 states and union territories.** New runs start with Tamil Nadu,
Maharashtra and Uttar Pradesh; any of the 34 can be chosen. Two are not listed, on purpose:
Manipur (the NFHS-6 fact-sheet PDF has no Manipur sheet) and Chandigarh (NFHS-6 suppresses its rural
men's internet figure, and a missing figure is an error here, never a guess). Delhi, Lakshadweep and
some small territories carry a few figures NFHS-6 marks as based on very few cases; those rows are
flagged `small sample` in the `caution` column.

**How the 31 added states were sourced.** NFHS-6 and HCES figures were read from the source PDFs
(4 printed pages per state in the NFHS-6 file, alphabetical), then read a second time
independently and compared; the one disagreement (Rajasthan's mobile-phone row) was settled against
the printed page. The 36 figures for the original three states matched what was already here, every
published total lies between its urban and rural figure (a test enforces this), and the 22 TRAI
circles add up to the all-India total in the release. These were read by a language model from the
PDFs, not typed from a spreadsheet, so a spot-check against the sources is still worthwhile.
Main languages for the added states are our assumption, tagged as such on every persona.

### What is assumed

- Half of each state is women and half men. States get equal shares of the crowd, so the report weights its
  total by each state's [2026 projected population](https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf)
  times its NFHS-6 internet use. The feed itself is not weighted.
- Ages are spread evenly from 18 to 49 (unless the persona dataset supplies them).
- Everyone has the state's main language (Tamil, Marathi or Hindi).
- Online habits (60% quiet, 30% occasional, 10% loud) and who follows whom. Across states, people with more
  online users are followed more often.
- Each person gets two mild leanings about ads (such as enjoying a joke or watching the price). They can be
  switched off. The report shows the negative share for each leaning and warns when they are far apart.
- Women's schooling and phone figures cover all women in an area but are applied to online
  women. Phone ownership and internet use are drawn separately.
- Spending is the area average, not a person's income.

### Add more

- **Synthetic personas:** `.venv/bin/python -m pip install datasets`, then `.venv/bin/python scripts/fetch_personas.py`.
  This adds age, work, education, district and interests. Items that mention religion or caste
  are filtered out with a simple word list, which can miss things.
- **Community notes:** add rows to `community_notes/notes.csv`
  ([rules](community_notes/CONTRIBUTING.md)). The file ships empty, because nothing is made up
  to fill it. Notes without a source are ignored. **This is the most useful thing you can
  contribute.**

## Tests

```bash
.venv/bin/python -m unittest discover -s tests
```

| Tested | Not tested yet |
|---|---|
| The automated tests, on Linux and macOS with Python 3.11 | Claude, OpenAI and Ollama with a real model |
| Screens in a headless Chromium browser, at desktop and phone width | The real persona dataset download |
| Both model request formats, against a stand-in server | Windows |
| Engine runs of up to 100,000 accounts, in demo mode, and 40 rounds at 10,000 | Whether any result matches real reactions |
| Reading a PDF, a Word file and web pages from a local test server | Fetching a real public web page (the test machine has no direct internet), and scanned PDFs (they have no text) |
| `docker compose config` | `docker build` and running the container |
| A few runs of 1,000 people with Sarvam | Brief reading, the document map, tension mapping, report questions and interviews with a real model (only tried against a stand-in server) |

## Known limits

- One feed shaped like X. Nothing about WhatsApp, YouTube, Instagram or TV.
- Text only. For a film, describe it. PDFs are read for their text, so scans and images are not
  read. Only the first 12 pieces of a long document are read.
- The second copy repeats brand replies to specific posts only when the post exists in both
  copies (the campaign and the brand's own posts); the report says how many could not be repeated.
- The two copies are two draws from the same model and data. They show a result is not a fluke of
  one draw; they cannot show it is right.
- Language quality depends entirely on the model.
- People voiced in the same call may sound more alike than separate people would. This has not
  been measured.
- The [OASIS authors report](https://arxiv.org/abs/2411.11581) that their agents pile on to
  negative comments more than people do.
- OASIS 0.2.6 has a bug when a feed starts with a quote post; `mentat/stage.py` works around it.

## Roadmap

- A published comparison with how a real campaign was received.
- Google's [ABCDs Detector](https://github.com/google-marketing-solutions/abcds-detector) as an
  optional check for finished videos (it needs a Google Cloud project with billing).
- More states.
- Rewinding a run to compare two brand moves side by side.
- Testing a past campaign whose real outcome is known, to see whether the simulation points the same way.

## The website

`site/` is a static website (no build step) that presents the product to brands and agencies
with the sourced figures and the cost estimate. Its numbers are read from
`site/data/`, which `python scripts/site_data.py` rebuilds from `data/state_facts.csv` and the
engine; a test fails if they drift. The social preview image `site/og.png` is drawn from the same data by
`python scripts/og_image.py` (needs Playwright). The logo and every icon are drawn from one definition by
`python scripts/brand.py`. The state outlines in the scrolling map come from
`python scripts/site_map.py <india-maps-data>` (Census 2011 districts, with later state changes; the page labels the map
as for orientation only). To preview it: `python -m http.server -d site 8800`. To
host it on Vercel, import the repository and set the root directory to `site`. The two fonts
(Roboto, Libre Baskerville) are served from `site/fonts` under the SIL Open Font Licence.

## Licence and credits

Code: [Apache-2.0](LICENSE). Data and dependencies keep their own terms; read
[`THIRD_PARTY.md`](THIRD_PARTY.md) before sharing or deploying. One dependency of the engine
is GPL.

Built on [OASIS](https://github.com/camel-ai/oasis) by CAMEL-AI
([paper](https://arxiv.org/abs/2411.11581)). The idea of rehearsing public reaction with agents
was shown by [MiroFish](https://github.com/666ghj/MiroFish); no MiroFish code is used.

**Name.** The name comes from the *mentats* in Frank Herbert's *Dune*, people trained to work out what is
likely to happen from the information in front of them. This project has no connection to that work or its
rights holders. "Mentat Research" is the name of this open-source project; it is not a registered company, and the
name has not been checked for trademarks. The Python package and the command are both called `mentat`.
