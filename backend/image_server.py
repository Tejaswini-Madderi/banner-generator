"""
Flask microservice for Gemini image generation.
Run this separately on port 5001:
  python image_server.py
"""

import os
import base64
import hashlib
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(STATIC_DIR, exist_ok=True)


def generate_image_gemini(prompt: str) -> str | None:
    """Call Gemini image generation API and return local file URL."""
    if not GEMINI_API_KEY:
        print("[GEMINI] No API key set")
        return None

    try:
        import httpx

        response = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key={GEMINI_API_KEY}",
            json={
                "instances": [{"prompt": prompt}],
                "parameters": {
                    "sampleCount": 1,
                    "aspectRatio": "1:1",
                },
            },
            timeout=60.0,
        )

        print(f"[GEMINI] Status: {response.status_code}")

        if response.status_code != 200:
            print(f"[GEMINI] Error: {response.text[:300]}")
            return None

        data = response.json()
        predictions = data.get("predictions", [])
        if not predictions:
            print("[GEMINI] No predictions returned")
            return None

        img_b64 = predictions[0].get("bytesBase64Encoded", "")
        if not img_b64:
            print("[GEMINI] No image data in prediction")
            return None

        img_bytes = base64.b64decode(img_b64)
        filename = hashlib.md5(prompt.encode()).hexdigest()[:16] + ".png"
        filepath = os.path.join(STATIC_DIR, filename)
        with open(filepath, "wb") as f:
            f.write(img_bytes)
        print(f"[GEMINI] Image saved: {filename}")
        return f"http://localhost:8000/static/{filename}"

    except Exception as e:
        print(f"[GEMINI] Exception: {e}")
        return None


@app.route("/generate-image", methods=["POST"])
def generate_image():
    data = request.get_json()
    prompt = data.get("prompt", "")
    if not prompt:
        return jsonify({"error": "prompt required"}), 400

    url = generate_image_gemini(prompt)
    if url:
        return jsonify({"url": url})
    return jsonify({"error": "generation failed"}), 500


@app.route("/health")
def health():
    return jsonify({"status": "ok", "key_set": bool(GEMINI_API_KEY)})


if __name__ == "__main__":
    print(f"[GEMINI] API key set: {bool(GEMINI_API_KEY)}")
    app.run(port=5001, debug=False)
