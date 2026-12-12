# Rafiq — partner handoff, v25

This handoff extends v24 with the trained v24 MARBERT model installer and verified development metrics. It is a local research prototype, not a student-facing release or validated clinical service. This document supersedes earlier release-status claims in older README files. The app's normal response uses controlled templates; the experimental RAG/LLM draft endpoint remains disabled and is not connected to normal chat. The automated safety rules are incomplete and must not be relied on for emergencies.

## Files to receive

1. `Rafiq_v25_Partner_Project.zip` — code, mobile project, data and experiment scripts; extract first.
2. The three `Rafiq_v24_part_01.zip`, `Rafiq_v24_part_02.zip`, `Rafiq_v24_part_03.zip` files, OR the original downloaded `Rafiq_v24_MARBERT_Result.zip`. Keep the files private. The checkpoint is not contained in the project ZIP due to size.

## Install trained MARBERT on Windows

1. Extract the project ZIP. Open PowerShell in its extracted root (the folder containing `tools` and `rafiq_mvp_v5`).
2. Place all three model parts together in a folder, for example `C:\RafiqModelParts`. Do not unzip them.
3. Run `python tools/install_v24_model.py C:\RafiqModelParts`.
   Or pass the full path to the original result ZIP: `python tools/install_v24_model.py C:\path\Rafiq_v24_MARBERT_Result.zip`.
   The installer checks part hashes, full archive SHA256, model label order and development-report counts, and refuses to overwrite an existing model. Installation requires free disk space for the reconstructed ZIP and extracted checkpoint (roughly 1.3 GB in addition to the downloaded parts). Use a new extraction folder if a checkpoint is already present. It does not execute the included pickle file.

## Local backend (research demo only)

Recommended: Python 3.11 in a new virtual environment. From the extracted project root, in PowerShell:

```
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r rafiq_mvp_v5\response_manager\requirements.txt
python -m pip install "transformers==4.48.3" "torch"
$env:RAFIQ_ARABIC_EMOTION_BACKEND="marbert"
cd rafiq_mvp_v5\response_manager
python app.py
```

If PowerShell blocks activation, use the virtual environment's Python executable directly instead of changing system policy. Installation requires internet and adequate free disk. Check package/model compatibility on the actual machine; these steps have not been run end-to-end here. The Flask service binds to `127.0.0.1:5000` and must not be exposed to the public. Do not input actual sensitive student messages in a demo.

`GET /v1/capabilities` and `GET /v1/health/live` show service information. POST a synthetic JSON message to `/v1/respond` and inspect the response's model version and `emotion` field. English and mixed-language inputs may bypass emotion inference. Check version and `model_version` only for normal Arabic messages, since safety routing happens first. A detected risk intentionally bypasses model inference.

## Actual experiment and limitations

The model was trained externally in Colab: 19,227 training records and 2,416 inherited-label development records. Development accuracy 71.11%, macro F1 63.02%, anxiety precision 56.67%, recall 42.29%, F1 48.43%. Checkpoint was selected on dev, so these are not independent test results and cannot establish Palestinian performance, clinical accuracy or release readiness. The previous MARBERT had higher macro F1 (63.74%) but lower anxiety F1 (45.40%) on the same dev split; do not claim this v24 model is unequivocally best. No new v24 historical test or independent natural Palestinian test has been run.

Earlier `START_HERE_V24.md` correctly describes the code in v24 at packaging time but says training had not yet been run. Training subsequently finished and is described above. `results/marbert_historical_test_report.json` refers to the OLDER model, not this v24 checkpoint.

## Mobile

The inherited `mobile` folder is the partner's Expo app with the previous chat integration. Real-device and live API integration have not been verified here. A phone's localhost is the phone, not the computer: networking and access controls must be configured and tested appropriately, and must never expose a prototype with sensitive data to an untrusted network.

## Testing performed for this handoff

The separate uploader parts and reconstructed v24 ZIP were checksum-verified, its ZIP contents and label order checked, and the installer's original-archive and split-part paths tested on disposable target folders. Existing/new pure-Python unit tests pass locally. Actual Flask endpoint, PyTorch/Transformers inference, Ollama generation and mobile real-device operation were not tested in this environment. Review and deploy only under supervisor oversight after clinical, privacy and security approval.
