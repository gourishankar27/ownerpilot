# Phase 3: Smart help

Goal: the person can ask about their own business and add a job by speaking.

| Step                | Build                                                                                     | Done when                                                        | Needed from the owner                   | Status      |
| ------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------- | ----------- |
| 3.1 AI helper       | Answers from the person's own numbers, monthly question limits, "Should I take this job?" | It says "I don't know" when data is missing, and the limits hold | A paid AI account with a spending limit | Not started |
| 3.2 Voice job entry | A spoken job becomes a draft quote                                                        | Nothing is sent before the person checks it                      | Review                                  | Not started |

## Notes

- "Who owes me?" and "What did I make this month?" come straight from saved numbers, with no AI.
- "Should I take this job?" compares the job with the person's hourly pay goal. It is plain math, with no AI.
- Start with a small AI model and test it on real questions. Cap question length.
- Each spoken job counts as one AI question.
