# A Day on Edge

Original one-image editorial summary for the Make.fun News Image competition `news-image-20261205`.

## Entry

`main.ts` draws a deterministic 1024 × 1024 PNG using only Node's standard library and writes `/output/entry.png`. The four illustrated stories are dated 5 December 2026: the fatal Fujian tunnel fire, the F-16 loss and pilot rescue near Oman, the Russian drone strike by Zaporizhzhia's Christmas tree, and the MI6 chief's warning about AI and cyber risk at the Doha Forum.

The image uses no photographs, logos, external fonts, or third-party artwork. Its scenes are original, simplified editorial symbols. It does not present Iran's unverified tanker-explosion claims as established fact.

## Reporting checked

- [AP: Fire breaks out in Chinese traffic tunnel, killing 26](https://apnews.com/article/087df308d73958ecebf6ac71479e2f51)
- [AP: F-16 fighter jet goes down over the Strait of Hormuz and a drone boat helps rescue the pilot](https://apnews.com/article/96ed1f4b390d5e3e8be845d7e1181b46)
- [AP: Iran claims 5 oil tankers have exploded, and other Mideast news](https://apnews.com/article/9e75a295d3fb01036a73ab0c8fd96e6c) — AP says it could not independently verify Iran's tanker claims, which are not presented as established fact here.
- [The Guardian: Russian drones target people gathering round Christmas tree in Zaporizhzhia](https://www.theguardian.com/world/2026/dec/05/russian-drones-target-people-gathering-round-christmas-tree-in-zaporizhzhia)
- [AP: British spy chief warns of AI's catastrophic risks and cyber disruption ahead](https://apnews.com/article/0bed11c8e8a1962f0fe7afad612bf75e)
- [Euronews, 5 December 2026 archive](https://www.euronews.com/2026/12/05)

## Local run

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The Make.fun runner supplies `/output`; `MAKEFUN_OUTPUT_DIR` is only a local override. The program has no network access or package dependencies. It writes the same PNG bytes on every run.

## Competition checklist

- PNG, 1024 × 1024, well below 1 MiB.
- Node 22 entry point at the repository root (`main.ts`).
- MIT license.
- The competition requires the recorded coding-agent session transcripts with every submission. This workspace artifact is prepared locally; no account login, wallet signature, public repository creation, or submission has been performed.
- Before a GitHub submission, create the new public repository after the competition opened, add its live Make.fun badges and About topic/website, establish ownership, and use the site's `check` command with the actual transcript bundle. The competition deadline is 2026-12-07 00:00 UTC.
