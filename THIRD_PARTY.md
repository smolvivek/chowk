# Third-party software and data

This is a record of what was checked, not legal advice.

## Software

mentat's own code is Apache-2.0. It does not copy code from OASIS or any other project. The
dependencies are installed by you from the Python package index.

| Package | Licence in its package metadata | Note |
|---|---|---|
| camel-oasis 0.2.6 (OASIS) | Apache-2.0 | The platform engine. One internal formatting method is replaced at run time (see `mentat/stage.py`). |
| camel-ai 0.2.90 | Apache-2.0 | Required by OASIS |
| PyTorch | Apache-2.0 and other permissive licences | Required by OASIS |
| sentence-transformers, transformers | Apache 2.0 | Required by OASIS |
| **igraph 0.11.6** | **GNU GPL** | Required by OASIS and loaded when OASIS is imported |
| pypdf 7.2.0 | BSD-3-Clause | Reads text out of uploaded PDFs (`mentat/sources.py`) |
| certifi, tqdm | MPL-2.0 (tqdm also MIT) | Indirect |
| **nvidia-\* GPU libraries** | **NVIDIA proprietary** | Pulled in by the default PyTorch build on Linux. mentat needs no GPU. The automated tests on GitHub install the CPU-only PyTorch build to avoid them. |

About 138 packages were installed in the test environment. Only their metadata was scanned for
copyleft or proprietary terms; one (`cuda-toolkit`) declared no licence.

**Before you distribute a bundle** (a container image, an installer, a hosted product) rather
than this source, get advice on the GPL and NVIDIA items.

## Data

| Source | What is included here | Terms |
|---|---|---|
| NFHS-6 2023-24 fact sheets | Selected figures | Redistribution terms not checked |
| HCES 2023-24 fact sheet (MoSPI) | Selected figures | Redistribution terms not checked |
| TRAI subscription release, October 2026 | Selected figures (shown, not used to build people) | Redistribution terms not checked |
| Census 2011 urban share, via openindiadata.org | Three figures, from a secondary site | Redistribution terms not checked |
| NVIDIA Nemotron-Personas-India | Nothing; you download it | The Hugging Face card says CC BY 4.0, which requires attribution. NVIDIA's catalogue page also names an NVIDIA licence. Read both. |

Attribution if you use the persona dataset: "Nemotron-Personas-India" by NVIDIA,
https://huggingface.co/datasets/nvidia/Nemotron-Personas-India, CC BY 4.0. mentat samples rows
and uses a few columns.

Links for each figure are in `data/state_facts.csv`.
The screenshots in `docs/` show a few of these figures with their sources.

## Fonts

The website serves Roboto and Libre Baskerville from `site/fonts`, published under the SIL Open Font License.
The logo's lettering is drawn from Sora (SIL Open Font License, copy in `scripts/fonts/SORA-OFL.txt`).
Only `scripts/brand.py` reads Sora, to turn the letters into outlines; the website does not load it.

## Ideas

MiroFish showed the idea of rehearsing public reaction with agents. No MiroFish code is used.
