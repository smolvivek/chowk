# chowk

[![tests](https://github.com/smolvivek/chowk/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/smolvivek/chowk/actions/workflows/tests.yml)
[![licence](https://img.shields.io/badge/licence-Apache--2.0-0b4a7f)](LICENSE)
![python](https://img.shields.io/badge/python-3.11-0b4a7f)

**Rehearse how an ad campaign might get talked about by audiences in India, state by state.**

Post your ad into an X-like feed. A simulated crowd in Tamil Nadu, Maharashtra and Uttar
Pradesh, up to 100,000 accounts, scrolls past it, likes it, shares it, jokes about it or
argues. You answer as the brand, run another round and read a plain-English report.

![The new run screen](docs/screenshots/new-run.png)

> [!IMPORTANT]
> This is a learning project and a rehearsal, **not a forecast**. No real person says anything
> here. It has not yet been run with a real language model, and no result has been compared
> with how real people reacted. It does not score ads and does not replace research.

## What you can do with it

- **Watch a crowd, not a single verdict.** Who reacts, who stays silent, what travels from one
  state to another.
- **Answer as the brand.** Reply, post a statement, apologise, joke back, pull the ad or stay
  quiet, then see the next round.
- **Start from your brief.** Paste or load a brief (any format of writing; there is no template).
  The model lists the category, audience, rival brands, claims and likely sore points, each
  with the exact words it relied on. Anything whose words are not in the brief is dropped, you
  edit the list, and the rival, fact-checker and outrage accounts use it.
- **Map the tensions.** Once the lists are confirmed, the model links a rival to a claim it
  disputes, a rival to a sore point it could use, and a sore point to a claim it weakens. Each
  link needs words from the brief or it is dropped; you can remove any. The links go into the
  model prompts and the rival, fact-checker and outrage accounts.
- **Ask the report.** Ask a question about a finished run. The model sees the report's counts and
  up to 40 written reactions picked for the question, and must cite them by number. Citations to
  anything not shown are removed, and the cited reactions are listed under the answer.
- **Interview anyone.** Open any simulated account and ask why it reacted. The answer is built
  only from that account's facts, what it did and the posts it saw, and is labelled simulated.
- **Read the turning points.** The report calls out rounds where reactions or the negative
  share moved a lot. It reads these off the counts and infers nothing.
- **Check every persona fact.** Each one is tagged as a published figure, a synthetic dataset
  value, an assumption, a community note or a scripted role, with a link where there is one.
- **Use the model you want.** Sarvam, Claude, OpenAI or any compatible server, including one on
  your own computer. Or none, to try the machinery.

![Every fact on a persona shows its source](docs/screenshots/person-sources.png)

## Run it

You need Python 3.11 and about 6 GB of free disk (the engine pulls in PyTorch).

```bash
git clone https://github.com/smolvivek/chowk.git
cd chowk
python3.11 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m chowk
```

Open http://127.0.0.1:8765.

Without settings it starts in **demo mode**: actions are dice rolls and the text is obvious
placeholder. It shows how the screens work. It tells you nothing about your ad.

## Connect a model

Copy `.env.example` to `.env`, fill it in and restart.

| Voices | Settings |
|---|---|
| Sarvam (Indian languages) | `CHOWK_PROVIDER=sarvam`, `CHOWK_API_KEY=...` |
| Claude | `CHOWK_PROVIDER=anthropic`, `CHOWK_API_KEY=...`, optional `CHOWK_MODEL` |
| OpenAI or a compatible service | `CHOWK_PROVIDER=openai`, `CHOWK_API_KEY=...`, `CHOWK_MODEL=...` |
| A model on your computer (Ollama) | `CHOWK_PROVIDER=openai`, `CHOWK_MODEL=...`, `CHOWK_BASE_URL=http://localhost:11434/v1` |

Your campaign text goes to the provider you choose. Do not paste confidential client work
unless you are allowed to send it there.

## How big can the crowd be?

The default is 10,000. Every account has its own facts, follows, feed and choice. To keep the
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
| 1,000 | 180 | 0.4M / 0.07M | Rs 5 | 3 minutes |
| 10,000 | 1,700 | 3.6M / 0.7M | Rs 52 | 29 minutes |
| 30,000 | 5,200 | 11M / 2M | Rs 160 | 1.5 hours |
| 100,000 | 17,300 | 36M / 6.7M | Rs 520 | 5 hours |

A bigger crowd is **not** more accuracy. One model voices everyone. And without the optional
persona dataset there are only so many combinations of facts:

| Crowd | Different fact sheets |
|---:|---:|
| 1,000 | 934 |
| 10,000 | 5,717 |
| 100,000 | 14,336 |

The app shows this number for every run. For other plans, set `CHOWK_CALLS_PER_MINUTE` and
`CHOWK_PARALLEL_CALLS`. A run can be stopped part way; answers already in are kept.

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

### What is assumed

- Half of each state is women and half men. States get equal shares of the crowd.
- Ages are spread evenly from 18 to 49 (unless the persona dataset supplies them).
- Everyone has the state's main language (Tamil, Marathi or Hindi).
- Online habits (60% quiet, 30% occasional, 10% loud), attitudes to ads and who follows whom.
- Women's schooling and phone figures cover all women in an area but are applied to online
  women. Phone ownership and internet use are drawn separately.
- Spending is the area average, not a person's income.

### Add more

- **Synthetic personas:** `pip install datasets`, then `python scripts/fetch_personas.py`.
  This adds age, work, education, district and interests. Items that mention religion or caste
  are filtered out with a simple word list, which can miss things.
- **Community notes:** add rows to `community_notes/notes.csv`
  ([rules](community_notes/CONTRIBUTING.md)). The file ships empty, because nothing is made up
  to fill it. Notes without a source are ignored. **This is the most useful thing you can
  contribute.**

## Tests

```bash
python -m unittest discover -s tests
```

| Tested | Not tested yet |
|---|---|
| The automated tests, on Linux with Python 3.11 | Any real model (Sarvam, Claude, OpenAI, Ollama), so brief reading, tension mapping, report questions and interviews were only tried against a stand-in server |
| Screens in a headless Chromium browser, at desktop and phone width | The real persona dataset download |
| Both model request formats, against a stand-in server | macOS and Windows |
| Engine runs of up to 100,000 accounts, in demo mode | Whether any result matches real reactions |

## Known limits

- One feed shaped like X. Nothing about WhatsApp, YouTube, Instagram or TV.
- Text only. For a film, describe it. Briefs are read as text (.txt or .md, or pasted); PDF and
  Word files are not read yet.
- Language quality depends entirely on the model.
- People voiced in the same call may sound more alike than separate people would. This has not
  been measured.
- The [OASIS authors report](https://arxiv.org/abs/2411.11581) that their agents pile on to
  negative comments more than people do.
- OASIS 0.2.6 has a bug when a feed starts with a quote post; `chowk/stage.py` works around it.

## Roadmap

- A first run with a real model, and a published comparison with how a real campaign was received.
- Google's [ABCDs Detector](https://github.com/google-marketing-solutions/abcds-detector) as an
  optional check for finished videos (it needs a Google Cloud project with billing).
- More states.
- Rewinding a run to compare two brand moves side by side.

## Licence and credits

Code: [Apache-2.0](LICENSE). Data and dependencies keep their own terms; read
[`THIRD_PARTY.md`](THIRD_PARTY.md) before sharing or deploying. One dependency of the engine
is GPL.

Built on [OASIS](https://github.com/camel-ai/oasis) by CAMEL-AI
([paper](https://arxiv.org/abs/2411.11581)). The idea of rehearsing public reaction with agents
was shown by [MiroFish](https://github.com/666ghj/MiroFish); no MiroFish code is used.

The name "chowk" (a town square) has not been checked for trademarks.
