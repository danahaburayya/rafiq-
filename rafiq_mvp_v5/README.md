# Rafiq v15 — bilingual controlled support-routing backend

This package is the working backend upgrade over v13. It includes real v14
processed datasets, retrained Arabic and English models, a bilingual API route,
hybrid local RAG, test suite, Docker demo configuration, and a frontend API
contract. The frontend remains a separate integration surface for the partner.

Arabic model upgrade: `reproducibility/train_marbert_v15.py` provides a
reproducible MARBERT fine-tune and the API selects its local reviewed
checkpoint automatically when present. Palestinian Shami text is included only
as unlabelled dialect reference data; see `docs/PALESTINIAN_DATA_AND_MARBERT_V15.md`.

## Run the v14 backend

```bash
python reproducibility/build_v14_datasets.py
python reproducibility/train_arabic_emotion_v14.py
python reproducibility/train_english_emotion_v14.py
python scripts/evaluate_rag_v14.py
cd response_manager && python -m unittest -v test_response_manager.py test_hybrid_intent.py test_intent_router.py test_api_integration.py
python app.py
```

The API exposes `POST /v1/respond`, `GET /v1/knowledge/search`,
`GET /v1/capabilities`, and `GET /v1/health/live`. The partner should use
`openapi/rafiq-v1.yaml` and `frontend/BACKEND_CONTRACT_V14.md`.

---

# Rafiq v13 — anxiety-prioritized controlled Arabic support-routing prototype

Rafiq is a **research-only, non-diagnostic** Arabic support-routing prototype.
It is not therapy, a medical device, crisis monitoring, or a replacement for a
licensed professional. This release replaces earlier v3/v4 readmes as the
current package statement.

## What is genuinely complete

- A reproducible five-class Arabic emotion baseline (`anger`, `anxiety`,
  `fear`, `sadness`, `positive_mood`) with development-set selection and a
  locked-test result.
- A saved anxiety-prioritized emotion model, complete metrics, confusion matrix, and test error file.
- Data-quality audit plus a clear, balanced Palestinian-Arabic human-review
  set; inherited unclear translated examples are quarantined from that review.
- Controlled safety-first response routing, bounded intent handling, and
  auditable lexical knowledge retrieval.
- A conservative language guard: English-only and Arabic–English mixed input
  is **not** classified by the Arabic model until it has approved evaluation.
- Automated tests for safety override, response policy, API contract, and the
  language guard.
- A packaged hybrid five-context intent router: Palestinian/English rules are
  first, with conservative TF-IDF + Logistic Regression backoff for messages
  not resolved by exactly one rule category.
- A responsive Arabic-first web interface served from the same Flask app at
  `/`, plus Docker/Compose files for an integrated local demonstration.
- A completed two-reviewer Palestinian review artifact: 100 project-authored
  prompts are approved after documented spelling normalization. It is a quality
  gate, not a natural-corpus training result.

## Current emotion evaluation (v13 anxiety-prioritized candidate)

The selected TF–IDF character n-grams + anxiety-prioritized LinearSVC model
achieved **67.93% held-out accuracy**, **58.71% macro-F1**, and **39.88%
anxiety F1** on the inherited/silver-labelled five-class Arabic dataset (2,429
locked test rows). The preceding v10 baseline had 66.86% accuracy, 59.56%
macro-F1, and 39.18% anxiety F1. v13 therefore improves the targeted class and
overall accuracy, with a small macro-F1 trade-off that is retained in the
report. These numbers are not Palestinian-dialect,
English, mixed-language, human-label, or clinical validation. See
`model/v13_anxiety_tuned/metrics_v13.json` for all metrics and
`model/v13_anxiety_tuned/test_misclassifications_v13.csv`
for all held-out errors.

## Intent-routing evidence and limits

The live router uses the partner-supplied `intent_hybrid.joblib` model together
with transparent rules for the five official labels: `academic_pressure`,
`commuting`, `family_pressure`, `motivation`, and `other`. The 100-row partner
review export was repaired into a UTF-8 spreadsheet at
`research/intent/datasets/partner_reviewed_intent_v12_utf8.csv`; it is kept as
review/evaluation evidence and is not silently added to model training.
The model's development corpus remains small, so its scores must not be
presented as population-level accuracy. See `FINAL_HANDOFF_V12.md`.

## Do not make these claims

- Do not call this a final seven-class model.
- Do not claim Palestinian-dialect, English, or clinical accuracy.
- Do not merge the experimental seven-label dataset until its label mapping and
  human review have been completed.
- Do not use it for diagnosis, medication, emergency response, or autonomous
  psychotherapy.

## Run

```bash
python -m pip install -r response_manager/requirements.txt
python reproducibility/audit_and_prepare_review.py
python reproducibility/finalize_palestinian_review.py
python reproducibility/train_v5_1_baseline.py
cd response_manager && python -m unittest -v test_response_manager.py test_api_integration.py
cd response_manager && python app.py
```

Then call:

```bash
curl -X POST http://127.0.0.1:5000/v1/respond \
  -H 'Content-Type: application/json' \
  -d '{"message":"أنا متوتر من الامتحان"}'
```

## Read these first

| File | Why it matters |
| --- | --- |
| `FINAL_HANDOFF_V8.md` | previous data-governance handoff and verification evidence |
| `FINAL_HANDOFF_V9.md` | latest intent integration, verification, and remaining gates |
| `FINAL_HANDOFF_V10.md` | cleaned approved-data baseline and exact v10 results |
| `FINAL_HANDOFF_V11.md` | approved GitHub imports and separate English experiment |
| `FINAL_HANDOFF_V12.md` | consolidated partner intent merge and current release status |
| `FINAL_HANDOFF_V13.md` | anxiety improvement, data-source review, and exact trade-offs |
| `docs/APPROVED_GITHUB_IMPORT_V11.md` | exact source-import evidence and raw-data limits |
| `data/curated_v10/` | clean dataset, quarantine evidence, audit queue and report |
| `docs/INTENT_INTEGRATION_V9.md` | official intent taxonomy and integration contract |
| `research/intent/` | partner intent data, evaluation evidence, hybrid model documentation |
| `docs/FINALIZATION_STATUS_V5_1.md` | historical baseline status and release gate |
| `docs/LABEL_TAXONOMY_DECISION_V5_1.md` | why the classifier is five-class and how to resolve the seven-label data |
| `docs/RUNBOOK_V5_1.md` | exact reproducibility and API steps |
| `data/review_ready_v6/` | the only active clear Palestinian human-review queue |
| `data/approved_palestinian_v6/` | adjudicated review data and agreement summary |
| `frontend/` | responsive Arabic-first research interface |
| `docs/DEPLOYMENT_AND_PRIVACY_V7.md` | local Docker run and external-use requirements |
| `docs/NEXT_ACTIONS_V8.md` | exact completed work, current limits, and the next 72-hour plan |
| `docs/LICENCE_AND_DATA_ACQUISITION_V8.md` | licence-safe Palestinian-data acquisition and intake gates |
| `data/external_source_registry_v8.csv` | researched sources and their permitted current role |
| `docs/DATA_QUALITY_CORRECTION_V6.md` | why inherited unclear text is not used for human review |
| `model/metrics_v5_1.json` | exact model configuration and results |

The old reports are preserved as project history only; v5.1 documents define
the current result.
# V20 NOTICE — RESEARCH ONLY

Start with `START_HERE_V20.md`. Older documentation below and in historical
handoffs describes earlier releases and may be out of date. In particular,
the KB and response templates require clinical review; the API does not use
retrieved content to generate responses. This project is not approved for a
public or student-facing pilot. MARBERT does not become active automatically.

