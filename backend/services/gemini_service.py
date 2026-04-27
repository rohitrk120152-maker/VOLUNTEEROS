# ═══════════════════════════════════════════════════════════
# VolunteerOS — Gemini AI Service
# Handles both AI pipelines:
#   1. Data Extraction: raw text → structured CommunityNeeds
#   2. Smart Matching: need + volunteers → ranked matches
# Uses google-generativeai SDK (Gemini 2.0 Flash)
# ═══════════════════════════════════════════════════════════

import os
import json
import re
import google.generativeai as genai
from typing import List, Dict, Any

genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))
MODEL = "gemini-2.0-flash"


# ── EXTRACTION PROMPT ─────────────────────────────────────
EXTRACTION_SYSTEM = """You are the AI extraction engine for VolunteerOS — a platform for NGOs in rural Bihar, India.

Extract ALL community needs from raw field data (WhatsApp messages, field reports, handwritten notes, CSV rows — any format).

Return ONLY a valid JSON array. No markdown, no backticks, no explanation. Each item:
{
  "title": "short clear title (max 10 words)",
  "category": "Healthcare | Education | Food Security | Livelihood | Disaster Relief",
  "priority": "Critical | High | Medium | Low",
  "district": "district name in Bihar",
  "state": "Bihar",
  "families_affected": <integer>,
  "skills_required": ["skill1", "skill2"],
  "description": "1-2 clear sentences describing the need",
  "lat": <float latitude, estimate for district center if unknown>,
  "lng": <float longitude, estimate for district center if unknown>,
  "confidence": <float 0.70-1.00>,
  "suspicious": <true if data seems fabricated or duplicate, else false>
}

Priority rules:
- Critical: immediate life risk OR disease outbreak OR 200+ families OR disaster
- High: 50-200 families OR urgent basic need (food, water, shelter)
- Medium: <50 families OR skill training OR development programs
- Low: awareness, non-urgent planning

Bihar district lat/lng references:
Patna(25.59,85.13), Vaishali(25.68,85.22), Muzaffarpur(26.12,85.39), 
Darbhanga(26.18,85.91), Sitamarhi(26.59,85.49), Samastipur(25.86,85.78),
Begusarai(25.42,86.13), Nalanda(25.12,85.45), Bhojpur(25.57,84.60),
Gaya(24.79,84.99), Chapra(25.77,84.75), Madhubani(26.35,86.07)"""


# ── MATCHING PROMPT ───────────────────────────────────────
MATCHING_SYSTEM = """You are the smart volunteer matching engine for VolunteerOS.

Score each volunteer for the given community need (0-100) using EXACTLY these weighted factors:
- Skill alignment: 35 points (semantic match — "Doctor" matches "Medical Camp support", "First Aid")
- Geographic proximity: 25 points (same district=25, same state=15, elsewhere=5)
- Availability fit: 20 points (Full-time=20 for Critical/20 for others; Weekends=10; Part-time=12)
- Trust rating: 12 points (trust/5.0 * 12, rounded)
- Past experience: 8 points (min(assignments/30.0, 1.0) * 8, rounded)

Return ONLY a valid JSON array, no markdown. Each item:
{
  "volunteer_id": "<id>",
  "volunteer_name": "<name>",
  "score": <integer 0-100>,
  "skill_score": <integer 0-35>,
  "geo_score": <integer 0-25>,
  "avail_score": <integer 0-20>,
  "trust_score": <integer 0-12>,
  "exp_score": <integer 0-8>,
  "reason": "2 clear sentences explaining this volunteer's match and any caveats"
}"""


class GeminiService:

    # ── 1. DATA EXTRACTION ────────────────────────────────
    @staticmethod
    async def extract_needs(raw_text: str) -> List[Dict[str, Any]]:
        """
        Send raw field data to Gemini 2.0 Flash.
        Returns list of structured community need dicts.
        """
        try:
            model = genai.GenerativeModel(
                model_name=MODEL,
                system_instruction=EXTRACTION_SYSTEM
            )
            response = model.generate_content(
                f"Extract all community needs from this field data:\n\n{raw_text}",
                generation_config=genai.GenerationConfig(
                    temperature=0.1,
                    max_output_tokens=2000,
                )
            )
            text = response.text.strip()
            # Strip markdown fences if present
            text = re.sub(r"```json|```", "", text).strip()
            needs = json.loads(text)
            return needs if isinstance(needs, list) else []

        except json.JSONDecodeError as e:
            raise ValueError(f"Gemini returned invalid JSON: {e}")
        except Exception as e:
            raise RuntimeError(f"Gemini extraction failed: {e}")

    # ── 2. VOLUNTEER MATCHING ─────────────────────────────
    @staticmethod
    async def match_volunteers(need: Dict, volunteers: List[Dict]) -> List[Dict]:
        """
        Score and rank volunteers for a given community need.
        Returns ranked list with scores and reasoning.
        """
        try:
            model = genai.GenerativeModel(
                model_name=MODEL,
                system_instruction=MATCHING_SYSTEM
            )
            prompt = (
                f"Need:\n{json.dumps(need, indent=2)}\n\n"
                f"Volunteers:\n{json.dumps(volunteers, indent=2)}"
            )
            response = model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.2,
                    max_output_tokens=1500,
                )
            )
            text = response.text.strip()
            text = re.sub(r"```json|```", "", text).strip()
            matches = json.loads(text)
            if isinstance(matches, list):
                matches.sort(key=lambda x: x.get("score", 0), reverse=True)
            return matches

        except json.JSONDecodeError as e:
            raise ValueError(f"Gemini returned invalid JSON for matching: {e}")
        except Exception as e:
            raise RuntimeError(f"Gemini matching failed: {e}")

    # ── 3. SUMMARISE UPLOAD ───────────────────────────────
    @staticmethod
    async def summarise_upload(raw_text: str, needs_count: int) -> str:
        """Generate a human-readable summary of an upload batch."""
        try:
            model = genai.GenerativeModel(model_name=MODEL)
            response = model.generate_content(
                f"Write a 2-sentence summary for an NGO field data upload that contained "
                f"{needs_count} community needs. Raw data excerpt:\n{raw_text[:500]}",
                generation_config=genai.GenerationConfig(
                    temperature=0.3, max_output_tokens=150)
            )
            return response.text.strip()
        except Exception:
            return f"Batch upload processed. {needs_count} community needs extracted."
