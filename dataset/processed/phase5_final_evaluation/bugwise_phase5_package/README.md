# BUGWISE - PHASE 5 MODEL PACKAGE

## Overview

This package contains the initial AI/ML artifacts,
retrieval components, explainability outputs,
monitoring reports, and evaluation documentation
created during BugWise Phase 5.

## Package Components

### 1. Priority Classification

TF-IDF and Logistic Regression pipeline.

Four priority classes:
High, Low, Normal, Urgent.

The model has known class-imbalance limitations.
The minority-class performance should be considered
before using predictions for operational decisions.

### 2. Resolution-Time Prediction

An experimental TF-IDF and Ridge regression model,
where available.

The regression experiment showed weak baseline-level
performance. It is not a dependable operational
resolution-time estimator.

### 3. Duplicate Detection

Word-level and character-level TF-IDF with cosine
similarity and a FAISS-independent retrieval artifact.

The audit suggestions are provisional.
Independent duplicate ground-truth validation
has not yet been completed.

### 4. RAG Historical Bug Retrieval

Sentence Transformers embeddings, FAISS index,
historical bug chunks and reusable retriever code.

Embedding model:
sentence-transformers/all-MiniLM-L6-v2

The embedding model may need to be downloaded
from its model repository when initializing retrieval.

### 5. RAG Answer Generation

LangChain and local Ollama integration.

Configured local model:
llama3.2:3b

Ollama and its model weights are runtime dependencies
and are not included in this package archive.

### 6. SHAP Explainability

Global, class-specific and individual explanations
for the saved priority classifier.

The explanations represent model behavior,
not causal relationships.

### 7. Feedback and Drift Monitoring

Feedback schema, logger validation, offline drift
reports and monitoring visualizations.

Actual user feedback has not yet been collected.
Continuous production monitoring is not active.

## Runtime Notes

The saved scikit-learn model artifacts should be loaded
using a compatible Python environment and compatible
versions of their dependencies.

FAISS retrieval requires faiss-cpu,
sentence-transformers and the saved index/chunk files.

Local RAG answer generation requires Ollama,
the configured Llama model and langchain-ollama.

No API credentials or .env files are included.

## Important Evaluation Limitations

- Priority classification has weak minority-class results.
- Resolution-time regression is not operationally reliable.
- Duplicate detection lacks independent ground truth.
- RAG retrieval relevance requires more formal evaluation.
- RAG answer grounding requires deeper review.
- Live feedback and production drift monitoring remain future work.
- This package does not establish production readiness.

## Next Development Phases

Phase 6: Python FastAPI backend.

Phase 7: React frontend.

Phase 8: Integration and testing.

Phase 9: Deployment, documentation and demonstration.