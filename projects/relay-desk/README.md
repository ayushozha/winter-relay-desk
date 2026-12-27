# Relay Desk

[Open the inbox](https://winterlabs.srv1165436.hstgr.cloud/relay-desk/) · [Watch the 45-second demo with captions](https://winterlabs.srv1165436.hstgr.cloud/relay-desk/watch.html)

**ForgeHacks December 2026 · AI for Social Good**

A school ride, an empty pantry and a broken latch can land in one volunteer inbox. Coordinators have to read the requests, choose a team and brief the next shift. Relay Desk lets them check a suggested team, inspect the evidence behind it, override it and export a handoff. A vague note stays unassigned until someone can ask for context.

## Reproduce the demo

1. Select **Ride to class**. The highlighted words are evidence for Transport. Open **Why this suggestion?** for a comparison with the other four teams.
2. Confirm the assignment. Select **A little help**. There is too little evidence for a default, so confirmation is disabled.
3. For this fictional example, assume the neighbor has since asked for a weekly call. Choose **Companionship** and confirm.
4. Open **Reviewed**. Both decisions are there. Reopen either to withdraw its training example. Export a CSV for the next shift. Unreviewed rows are explicitly marked.

The app can also take new messages. Its built-in samples are fictional. No data is persisted or transmitted by the app. Refreshing the page discards your changes. The exported CSV is a separate, unencrypted file containing the text you entered. Keep identifying details out of it.

## How the model works

An inspectable JavaScript classifier fits five teams to 60 short, original synthetic examples plus confirmed requests in this tab. The training examples live in [router.mjs](router.mjs). It deduplicates lowercase Unicode tokens per message and removes a small stop list. The title is excluded.

For each team it adds the log likelihood of each distinct known token under a multinomial Naive Bayes model with equal priors. With token count c, total team token count N and vocabulary size V, the conditional probability is (c + 0.35) / (N + 0.35 V). A stable softmax converts the five scores to normalized weights. To suggest a team it needs a weight of at least 0.56, a lead of 0.22 and a word more frequent for that team than for any other team. Those weights are internal comparisons. They have not been calibrated against actual outcomes.

Every confirmation retrains the next inference. Reopening removes that example. Use the **Model** tab to see the starter phrases and reproduce leave-one-out evaluation. On the synthetic set, 42 of 60 held-out examples receive the right suggestion, 18 are deferred and zero are misrouted. This is a development check on the same small set used for tuning. It provides no estimate of real-world performance. Short text, negation, other languages, multiple needs and inconsistent labels can mislead the model. Always review assignments. The prototype never dispatches messages.

## Why it might help

The design aims to reduce sorting work for small community groups without requiring a hosted model or collecting a central history. To evaluate it prospectively, compare review time, correction rate, deferrals and missed requests on a separate, consented set. No field impact is claimed. This tool is for routine volunteer tasks only.

## Run and test

Serve this folder with `python -m http.server 8090 --bind 127.0.0.1` and open http://127.0.0.1:8090/. There are no external runtime dependencies. Run `node --test router.test.mjs` with Node 22 or newer. The repository-level browser tests also verify corrections, review, reopening, CSV output, new entries, edits and reset.

## Provenance

The inbox, local model, example data, tests and film were created for this event on December 27, 2026. Ayush Ojha commissioned this project through OpenAI Codex. Codex handled design, implementation, synthetic examples, testing, documentation and submission preparation. Image generation informed the layout. The film uses Motion Studio, synthetic narration from Sound and real browser captures. No private messages, volunteer records, sponsor services or pre-existing entries were used.
