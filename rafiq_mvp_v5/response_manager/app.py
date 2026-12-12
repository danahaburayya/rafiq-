"""Flask API for the controlled Rafiq Response Manager."""

from __future__ import annotations

import sys
import uuid
import os
import secrets
from functools import lru_cache
from pathlib import Path

from flask import Flask, g, jsonify, request, send_from_directory

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from rag.knowledge_base import KnowledgeBase
from rag.research_generation import make_draft

from emotion_predictor import EmotionPredictor
from marbert_predictor import MarbertPredictor
from model_selection import select_arabic_model
from hybrid_intent import HybridIntentRouter
from language_guard import detect_language_route
from response_manager import ResponseManager


manager = ResponseManager()
intent_router = HybridIntentRouter()
ARABIC_MODEL_PATH = PACKAGE_ROOT / "model" / "arabic_emotion_v14" / "rafiq_arabic_emotion_v14.joblib"
ENGLISH_MODEL_PATH = PACKAGE_ROOT / "model" / "english_emotion_v14" / "rafiq_english_emotion_v14.joblib"
MARBERT_MODEL_DIR = PACKAGE_ROOT / "model" / "marbert_v15" / "best_model"
FRONTEND_PATH = PACKAGE_ROOT / "frontend"


def create_app() -> Flask:
    application = Flask(__name__)
    application.config.update(JSON_SORT_KEYS=False, MAX_CONTENT_LENGTH=16 * 1024)

    @application.before_request
    def add_request_id() -> None:
        # The id is traceability metadata only; message content is not logged.
        g.request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))[:80]

    @application.after_request
    def no_store(response):
        response.headers["X-Request-ID"] = g.get("request_id", "unknown")
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        # Native apps do not need CORS. Web demos may opt into exact origins;
        # no wildcard or credentials are accepted. CORS is not authentication.
        origin = request.headers.get("Origin", "")
        allowed = {value.strip() for value in os.environ.get("RAFIQ_DEMO_ALLOWED_ORIGINS", "").split(",") if value.strip() and value.strip() != "*"}
        if origin and origin in allowed:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type"
            response.headers.add("Vary", "Origin")
        return response

    return application


app = create_app()


@lru_cache(maxsize=1)
def get_predictor() -> EmotionPredictor:
    """Backward-compatible accessor for the Arabic v14 model."""
    return EmotionPredictor(ARABIC_MODEL_PATH)


@lru_cache(maxsize=1)
def get_marbert_predictor() -> MarbertPredictor:
    return MarbertPredictor(MARBERT_MODEL_DIR)


def get_arabic_predictor():
    selection = select_arabic_model(PACKAGE_ROOT)
    return (get_marbert_predictor() if selection.backend == "marbert" else get_predictor()), selection


@lru_cache(maxsize=1)
def get_english_predictor() -> EmotionPredictor:
    return EmotionPredictor(ENGLISH_MODEL_PATH)


@lru_cache(maxsize=1)
def get_knowledge_base() -> KnowledgeBase:
    """Load the curated, versioned knowledge base (not user conversations)."""
    return KnowledgeBase()


@app.get("/health")
@app.get("/v1/health/live")
def health():
    return jsonify({
        "status": "ok",
        "service": "rafiq-controlled-response-api",
        "api_version": "v1",
        "models_loaded": {"arabic_baseline": get_predictor.cache_info().currsize == 1, "arabic_marbert": get_marbert_predictor.cache_info().currsize == 1, "english": get_english_predictor.cache_info().currsize == 1},
        "stores_messages": False,
        "rag": get_knowledge_base().status(),
    })


@app.get("/v1/capabilities")
def capabilities():
    return jsonify({
        "api_version": "v1",
        "message_persistence": False,
        "emotion_models": {
            "arabic": {"active": select_arabic_model(PACKAGE_ROOT).as_dict(), "labels": ["anger", "anxiety", "fear", "sadness", "positive_mood"], "marbert_training_script": "reproducibility/train_marbert_v15.py"},
            "english": {"version": "rafiq_english_emotion_v14", "labels": ["anger", "anxiety", "fear", "sadness"]},
            "arabic_english_mixed": {"available": False, "reason": "no approved labelled mixed-language evaluation set"},
        },
        "llm_generation": {"available": False, "reason": "controlled-template mode remains enabled until grounded generation passes review"},
        "knowledge_base": get_knowledge_base().status(),
    })


@app.get("/")
def web_interface():
    """Serve the same-origin research interface for local deployment demos."""
    return send_from_directory(FRONTEND_PATH, "index.html")


@app.get("/<path:asset_path>")
def web_assets(asset_path: str):
    """Serve only existing front-end assets; API paths are registered above."""
    candidate = FRONTEND_PATH / asset_path
    if candidate.is_file():
        return send_from_directory(FRONTEND_PATH, asset_path)
    return jsonify({"error": "not found"}), 404


@app.post("/v1/knowledge/search")
def search_knowledge():
    """Research-only retrieval; POST avoids putting text in URL access logs."""
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "body must be a JSON object"}), 400
    query = payload.get("q")
    if not isinstance(query, str) or not query.strip() or len(query) > 2000:
        return jsonify({"error": "q must be a non-empty string of at most 2000 characters"}), 400
    try:
        top_k = min(max(int(payload.get("top_k", 3)), 1), 5)
    except (ValueError, TypeError):
        return jsonify({"error": "top_k must be an integer"}), 400
    kb = get_knowledge_base()
    return jsonify({
        "rag": kb.status(),
        "matches": [item.as_dict() for item in kb.search(query, top_k=top_k)],
    })


@app.post("/v1/research/rag-draft")
def research_rag_draft():
    """Explicitly enabled local research only; never serves generated chat."""
    token = os.environ.get("RAFIQ_RESEARCH_TOKEN", "")
    presented = request.headers.get("X-Rafiq-Research-Token", "")
    if (os.environ.get("RAFIQ_ENABLE_RESEARCH_RAG") != "1" or len(token) < 32
        or request.remote_addr not in ("127.0.0.1", "::1") or not secrets.compare_digest(token, presented)):
        return jsonify({"error": "not found"}), 404
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or payload.get("synthetic_only") is not True:
        return jsonify({"error": "synthetic_only must be true"}), 400
    message = payload.get("message")
    if not isinstance(message, str) or not message.strip() or len(message) > 2000:
        return jsonify({"error": "invalid message"}), 400
    route = manager.assess_safety_route(message)
    if route != "none":
        return jsonify({"status": "blocked", "reason": "safety_route", "draft": None})
    intent = intent_router.predict(message)
    if intent.restricted_flags:
        return jsonify({"status": "blocked", "reason": "restricted_request", "draft": None})
    matches = get_knowledge_base().search(message)
    result = make_draft(message, route, intent.restricted_flags, matches)
    return jsonify({"status": result.status, "reason": result.reason, "draft": result.text or None,
                    "citations": list(result.citations), "evidence": [m.as_dict() for m in matches],
                    "warning": "Unreviewed research draft; not for users or clinical use."})


@app.post("/v1/respond")
def respond():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "body must be a JSON object"}), 400
    message = payload.get("message")
    if not isinstance(message, str) or not message.strip():
        return jsonify({"error": "message must be a non-empty string"}), 400
    if len(message) > 2_000:
        return jsonify({"error": "message must not exceed 2000 characters"}), 400
    try:
        recent_turns = min(max(int(payload.get("recent_turns", 0)), 0), 5)
    except (TypeError, ValueError):
        return jsonify({"error": "recent_turns must be an integer"}), 400

    language = detect_language_route(message)
    # Hard route before loading or querying a model or the knowledge base.
    if manager.assess_safety_route(message) != "none":
        decision = manager.respond(message, None, None, [], None, recent_turns)
        result = decision.as_dict()
        result.update({
            "emotion": None,
            "intent": None,
            "model_version": "not_queried_for_safety",
            "stores_messages": False,
            "rag": {"used": False, "reason": "safety_override"},
            "knowledge_context": [],
            "language": language.as_dict(),
            "response_text": decision.response_en if language.mode == "english" and decision.response_en else decision.response_ar,
            "response_language": "en" if language.mode == "english" and decision.response_en else "ar",
            "request_id": g.request_id,
        })
        return jsonify(result)

    if not language.classifier_allowed:
        # The former version produced confident-looking but invalid outputs for
        # English/mixed input.  Refuse emotion classification until a labelled
        # evaluation set approves this mode; intent/safety remain separate.
        intent = intent_router.predict(message)
        result = manager.respond(
            message, None, None, intent.labels, intent.confidence, recent_turns,
            restricted_flags=intent.restricted_flags, cbt_flags=intent.cbt_flags,
        ).as_dict()
        result.update({
            "emotion": None,
            "intent": intent.as_dict(),
            "language": language.as_dict(),
            "model_version": "not_queried_language_not_validated",
            "stores_messages": False,
            "rag": {"used": False, "reason": "language_mode_not_validated"},
            "knowledge_context": [],
            "response_text": result["response_ar"],
            "response_language": "ar",
            "request_id": g.request_id,
        })
        return jsonify(result)

    try:
        if language.emotion_model == "arabic":
            predictor, arabic_selection = get_arabic_predictor()
            model_version = arabic_selection.version
        else:
            predictor, model_version = get_english_predictor(), "rafiq_english_emotion_v14"
        emotion = predictor.predict(message)
    except Exception:
        return jsonify({"error": "emotion model is unavailable; no response was generated"}), 503

    intent = intent_router.predict(message)
    retrieved = get_knowledge_base().search(message)
    decision = manager.respond(
        message=message,
        emotion_label=emotion.label,
        emotion_confidence=emotion.routing_confidence,
        intent_labels=intent.labels,
        intent_confidence=intent.confidence,
        recent_turns=recent_turns,
        restricted_flags=intent.restricted_flags,
        cbt_flags=intent.cbt_flags,
    )
    result = decision.as_dict()
    result.update({
        "emotion": emotion.as_dict(),
        "intent": intent.as_dict(),
        "language": language.as_dict(),
        "model_version": model_version,
        "stores_messages": False,
        "rag": {
            "used": bool(retrieved),
            "used_for_response": False,
            "mode": "retrieval_evidence_only",
            "backend": "auditable_lexical_retrieval_v1",
            "knowledge_base_version": get_knowledge_base().version,
        },
        "knowledge_context": [item.as_dict() for item in retrieved],
        "response_text": decision.response_en if language.mode == "english" and decision.response_en else decision.response_ar,
        "response_language": "en" if language.mode == "english" and decision.response_en else "ar",
        "request_id": g.request_id,
    })
    return jsonify(result)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
