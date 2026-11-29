# BugWise Model Card (honest limits)

Numbers below are measured on the held-out chronological test split of the Apache Cassandra
GitBugs data. They describe **how much to trust each AI module**.

## Priority prediction (TF-IDF + class-weighted Logistic Regression)

| Metric | Value |
| --- | --- |
| Test accuracy | 0.768 |
| Balanced accuracy | **0.410** |
| Macro F1 | **0.358** |
| Recall: Normal / High / Low / Urgent | 0.81 / 0.36 / 0.26 / 0.21 |

* The test set is ~93 % "Normal" (only 11 High and 14 Urgent bugs), so **accuracy is misleading** –
  a model that always says "Normal" scores ~93 %.
* Treat Urgent/High predictions as a *hint for a human reviewer*, not a decision.
  This is why the Human Review queue exists.
* A retrained candidate (`scripts/retrain_models.py`) reached 92 % accuracy but **lower balanced
  accuracy (0.349)**, so it was rejected and the original model kept. The retrain script now only
  promotes a model that does not lose balanced accuracy.

## Resolution-time and SLA bucket (TF-IDF + Ridge, temporally corrected split)

| Metric | Value |
| --- | --- |
| Median abs. error | ~245 h (constant baseline: ~277 h) |
| SLA bucket accuracy (4 classes) | 0.35 (chance = 0.25) |

* Only a modest improvement over a constant guess. Use as a rough hint, never as a commitment.

## Team routing

* Rule-based keyword matching across 10 teams; ~52 % agreement with an AI-assisted audit of 75
  bugs. It is flagged for human approval when confidence is low.

## Duplicate detection and RAG

* Cosine-similarity thresholds (0.3 / 0.5 / 0.7) have **no independent ground truth**; results are
  *similar-bug candidates*, not confirmed duplicates.
* RAG answers are grounded in retrieved bugs and citation-checked, but the LLM's claims are not
  independently verified.

## How to improve further

1. Collect more labelled Urgent/High bugs through Human Review (`--include-feedback` retraining).
2. Add sentence-embedding features and threshold tuning for minority classes.
3. Validate duplicate thresholds against labelled duplicate pairs.
