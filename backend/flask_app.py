"""
Flask + Gemini AI Banner Generator Backend
==========================================
Endpoint: POST /api/generate
Generates 3 creative banner variations using Google Gemini.
"""

import os
import json
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables from .env
load_dotenv()

app = Flask(__name__)
CORS(app)  # Allow all origins (frontend running as a file or local server)

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
    print("⚠️  WARNING: GEMINI_API_KEY not set in .env — AI generation will fail.")
else:
    genai.configure(api_key=GEMINI_API_KEY)
    print("✅ Gemini API configured.")

# Gemini model
MODEL_NAME = "gemini-2.0-flash"

# Theme-specific design metadata returned alongside AI text
THEME_META = {
    "sale": {
        "gradients": [
            "linear-gradient(135deg, #f97316 0%, #fbbf24 100%)",
            "linear-gradient(135deg, #ef4444 0%, #f97316 100%)",
            "linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)",
        ],
        "accent": "#f97316",
        "icon": "🛍️",
    },
    "festival": {
        "gradients": [
            "linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)",
            "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
            "linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)",
        ],
        "accent": "#8b5cf6",
        "icon": "🎉",
    },
    "event": {
        "gradients": [
            "linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)",
            "linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)",
            "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
        ],
        "accent": "#0ea5e9",
        "icon": "📅",
    },
    "announcement": {
        "gradients": [
            "linear-gradient(135deg, #1e40af 0%, #0ea5e9 100%)",
            "linear-gradient(135deg, #374151 0%, #6b7280 100%)",
            "linear-gradient(135deg, #0f172a 0%, #1e40af 100%)",
        ],
        "accent": "#1e40af",
        "icon": "📢",
    },
}

EMOTION_INSTRUCTIONS = {
    "exciting": "Use energetic, high-impact language with exclamation points and power words. Make it feel thrilling and irresistible.",
    "professional": "Use polished, confident, and authoritative language. Keep it sleek, trustworthy, and sophisticated.",
    "urgent": "Create a strong sense of scarcity and time pressure. Use action-driving phrases like 'Last chance', 'Ends tonight', 'Act now'.",
    "playful": "Use fun, witty, and lighthearted language with wordplay. Make it feel friendly and inviting.",
    "inspirational": "Use motivational, uplifting language that connects with emotions and bigger aspirations.",
    "elegant": "Use refined, luxury-focused language. Minimal, impactful, and aspirational.",
}


def build_prompt(campaign_name: str, campaign_type: str, emotion: str, theme: str) -> str:
    emotion_inst = EMOTION_INSTRUCTIONS.get(
        emotion, "Use compelling, engaging language."
    )
    theme_context = f"\nExtra context about the campaign theme: {theme}" if theme and theme.strip() else ""

    return f"""You are a world-class advertising copywriter. Generate exactly 3 unique banner variations for this campaign.

Campaign Details:
- Campaign Name: {campaign_name}
- Type: {campaign_type.upper()}
- Tone/Emotion: {emotion.upper()}
- Tone Instruction: {emotion_inst}{theme_context}

For each banner variation, create:
1. headline: A short, punchy main headline (max 6 words, ALL CAPS, include 1 relevant emoji)
2. subtext: A supporting line that adds detail or emotion (max 12 words, Title Case)
3. cta: A compelling call-to-action button text (max 4 words, Title Case)

Rules:
- Each variation must feel distinct — different angle, different hook
- Be specific to "{campaign_name}" — don't be generic
- Tailor every word to the {emotion} tone
- Make them feel premium and professional

Return ONLY a JSON array with exactly 3 objects in this format:
[
  {{"headline": "...", "subtext": "...", "cta": "..."}},
  {{"headline": "...", "subtext": "...", "cta": "..."}},
  {{"headline": "...", "subtext": "...", "cta": "..."}}
]

No markdown, no explanation, just raw JSON."""


def parse_gemini_response(text: str) -> list:
    """Extract JSON array from Gemini's response robustly."""
    # Try direct parse first
    text = text.strip()
    try:
        data = json.loads(text)
        if isinstance(data, list):
            return data
    except json.JSONDecodeError:
        pass

    # Try extracting JSON array with regex
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if match:
        try:
            data = json.loads(match.group())
            if isinstance(data, list):
                return data
        except json.JSONDecodeError:
            pass

    # Fallback: couldn't parse
    return []


@app.route("/api/generate", methods=["POST"])
def generate_banner():
    """
    Generate 3 AI-powered banner variations using Gemini.

    Request JSON:
      {
        "campaign_name": "Summer Sale",
        "type": "sale",
        "emotion": "exciting",
        "theme": "Beach vibes, sunscreen, swimwear brand"  // optional
      }

    Response JSON:
      {
        "campaign_name": "Summer Sale",
        "type": "sale",
        "emotion": "exciting",
        "banners": [
          {
            "headline": "☀️ SALE HITS THE BEACH",
            "subtext": "Up to 70% off all summer essentials",
            "cta": "Shop The Wave",
            "gradient": "linear-gradient(...)",
            "accent": "#f97316"
          },
          ...
        ]
      }
    """
    try:
        data = request.get_json(force=True)

        campaign_name = (data.get("campaign_name") or "").strip()
        campaign_type = (data.get("type") or "sale").strip().lower()
        emotion = (data.get("emotion") or "exciting").strip().lower()
        theme = (data.get("theme") or "").strip()

        # Validate
        if not campaign_name:
            return jsonify({"error": "campaign_name is required"}), 400

        if campaign_type not in THEME_META:
            return jsonify({
                "error": f"Invalid type. Choose from: {', '.join(THEME_META.keys())}"
            }), 400

        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
            return jsonify({
                "error": "GEMINI_API_KEY not configured. Add your key to backend/.env"
            }), 500

        # Build prompt and call Gemini
        prompt = build_prompt(campaign_name, campaign_type, emotion, theme)
        model = genai.GenerativeModel(MODEL_NAME)

        generation_config = genai.types.GenerationConfig(
            temperature=0.9,
            top_p=0.95,
            max_output_tokens=1024,
        )

        response = model.generate_content(prompt, generation_config=generation_config)
        raw_text = response.text

        # Parse response
        banner_texts = parse_gemini_response(raw_text)

        if not banner_texts or len(banner_texts) < 1:
            return jsonify({
                "error": "Gemini returned unexpected format. Try again.",
                "raw": raw_text[:500]
            }), 500

        # Ensure exactly 3
        banner_texts = banner_texts[:3]

        # Merge with design metadata
        meta = THEME_META[campaign_type]
        banners = []
        for i, bt in enumerate(banner_texts):
            banners.append({
                "headline": bt.get("headline", f"✨ {campaign_name.upper()}"),
                "subtext": bt.get("subtext", ""),
                "cta": bt.get("cta", "Learn More"),
                "gradient": meta["gradients"][i % len(meta["gradients"])],
                "accent": meta["accent"],
                "icon": meta["icon"],
            })

        return jsonify({
            "campaign_name": campaign_name,
            "type": campaign_type,
            "emotion": emotion,
            "banners": banners,
        })

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({"error": f"Server error: {str(e)}"}), 500


@app.route("/api/health", methods=["GET"])
def health():
    key_set = bool(GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here")
    return jsonify({
        "status": "ok",
        "gemini_key_configured": key_set,
        "model": MODEL_NAME
    })


if __name__ == "__main__":
    print("🚀 Flask + Gemini Banner Generator starting on http://localhost:5000")
    print("📋 Endpoints:")
    print("   POST /api/generate  — Generate AI banners")
    print("   GET  /api/health    — Health check")
    app.run(debug=True, port=5000, host="0.0.0.0")
