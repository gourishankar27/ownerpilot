# OwnerPilot build plan

This folder is the starting point for any build session. Read this page, then the file for the current phase.

OwnerPilot is becoming a simple money tool for anyone in the US who works for themselves: chefs, bartenders, caterers, mechanics, freelance developers, online sellers and more. Its promise is "know what to charge, and know what you actually made."

This plan is newer than `docs/roadmap.md` and `docs/product-direction.md`. Where they differ, follow this folder.

## Status

Last updated: December 28, 2026

| Phase                                                               | Steps      | Status          |
| ------------------------------------------------------------------- | ---------- | --------------- |
| [1. Price, quote and get paid](phase-1-get-paid.md)                 | 1.1 to 1.8 | 1.1 in progress |
| [2. Run the job](phase-2-run-the-job.md)                            | 2.1 to 2.2 | Not started     |
| [3. Smart help](phase-3-smart-help.md)                              | 3.1 to 3.2 | Not started     |
| [4. Money habits and sharing](phase-4-money-habits.md)              | 4.1 to 4.2 | Not started     |
| [5. Learn from past jobs, then launch](phase-5-learn-and-launch.md) | 5.1 to 5.4 | Not started     |

The US region change is in pull request #10, which is waiting for review.

## Decisions so far

- US market first: dollars and US dates.
- A general app for people who work for themselves. It is not a medical or pharmacy product.
- Two modes: **by job** for services, and **by product** for online sellers.
- All five phases ship together in one first version. Phases only set the build order.
- The app tracks who has paid. It never takes or moves customer payments.
- The AI helper has a monthly question limit.
- Android app on Google Play. Screens must be easy to use, informative and explain themselves.
- Everyday words on screen: "what you made", not "margin".

## Still open

- Which three kinds of work get starter lists first
- The visual look. The first clickable version felt too plain, and the redesign is paused until the owner restarts it
- Whether to add income goals and rough supply prices (national averages, no store names)

Left out for now: naming the cheapest store, automatic receipt reading, quarterly tax estimates, market price suggestions, booking and a searchable public profile.

## How to work

1. Take the first unfinished step. Do one step at a time, in order.
2. Make each step one small pull request. Split it if it gets too big.
3. Push often, so another session can continue if work stops partway.
4. A step is done when its check passes, the existing tests pass, and new screens work at phone size.
5. In the same pull request, update the step's status in its phase file and the table above.
6. The owner reviews and merges each step before the next one starts.

This repository is public, so pricing and business details are kept out of this folder. Do not add them, and do not describe unfixed security problems here.
