// ═══════════════════════════════════════════════════════════
// VolunteerOS — API Service Layer
// All backend calls go through this file.
// Base URL is configured here; swap for Cloud Run URL.
// ═══════════════════════════════════════════════════════════

const API = (() => {
  // ── CONFIG ────────────────────────────────────────────
  const BASE_URL = 'http://localhost:8000';
  const GEMINI_API_KEY = 'Enter api key'; 
  const GEMINI_URL = 'Enter the URL';

  let _token = null;

  // ── AUTH HEADER ───────────────────────────────────────
  function headers(extra = {}) {
    const h = { 'Content-Type': 'application/json', ...extra };
    if (_token) h['Authorization'] = `Bearer ${_token}`;
    return h;
  }

  // ── GENERIC FETCH ─────────────────────────────────────
  async function req(method, path, body = null) {
    try {
      const opts = { method, headers: headers() };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(BASE_URL + path, opts);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn('API offline, using local data:', e.message);
      return null; // Gracefully degrade to sample data
    }
  }

  // ── AUTH ENDPOINTS ────────────────────────────────────
  async function login(email, password, role) {
    const data = await req('POST', '/auth/login', { email, password, role });
    if (data?.token) _token = data.token;
    return data;
  }

  async function register(payload) {
    return await req('POST', '/auth/register', payload);
  }

  async function me() {
    return await req('GET', '/auth/me');
  }

  // ── NGO ENDPOINTS ─────────────────────────────────────
  async function getNGOs() { return await req('GET', '/ngos') || DATA.ngos; }
  async function getNGO(id) { return await req('GET', `/ngos/${id}`) || DATA.ngos.find(n => n.id === id); }
  async function verifyNGO(id) { return await req('PATCH', `/ngos/${id}/verify`); }
  async function getNGOAnalytics(id) { return await req('GET', `/ngos/${id}/analytics`); }

  // ── VOLUNTEER ENDPOINTS ───────────────────────────────
  async function getVolunteers(filters = {}) {
    const qs = new URLSearchParams(filters).toString();
    return await req('GET', `/volunteers${qs ? '?' + qs : ''}`) || DATA.volunteers;
  }
  async function getVolunteer(id) { return await req('GET', `/volunteers/${id}`) || DATA.volunteers.find(v => v.id === id); }
  async function updateVolunteer(id, payload) { return await req('PATCH', `/volunteers/${id}`, payload); }
  async function submitRating(id, payload) { return await req('PATCH', `/volunteers/${id}/rating`, payload); }

  // ── NEEDS ENDPOINTS ───────────────────────────────────
  async function getNeeds(filters = {}) {
    const qs = new URLSearchParams(filters).toString();
    return await req('GET', `/needs${qs ? '?' + qs : ''}`) || DATA.needs;
  }
  async function getNeed(id) { return await req('GET', `/needs/${id}`) || DATA.needs.find(n => n.id === id); }
  async function createNeed(payload) { return await req('POST', '/needs', payload); }
  async function updateNeedStatus(id, status) { return await req('PATCH', `/needs/${id}/status`, { status }); }
  async function getNeedsMap() { return await req('GET', '/needs/map') || DATA.needs.filter(n => n.lat && n.lng); }

  // ── UPLOAD ENDPOINTS ──────────────────────────────────
  async function uploadText(raw_text, ngo_id) {
    return await req('POST', '/upload/text', { raw_text, ngo_id });
  }
  async function getUploads() { return await req('GET', '/uploads'); }

  // ── MATCH ENDPOINTS ───────────────────────────────────
  async function runMatch(need_id) { return await req('POST', '/match', { need_id }); }
  async function confirmMatch(need_id, volunteer_id) { return await req('POST', '/match/confirm', { need_id, volunteer_id }); }
  async function completeMatch(match_id) { return await req('POST', '/match/complete', { match_id }); }
  async function rateMatch(match_id, rating, comment) { return await req('POST', '/match/rate', { match_id, rating, comment }); }

  // ── ANALYTICS ENDPOINTS ───────────────────────────────
  async function getSummary() { return await req('GET', '/analytics/summary'); }
  async function getMapData() { return await req('GET', '/analytics/map'); }
  async function getLeaderboard() { return await req('GET', '/analytics/leaderboard') || [...DATA.volunteers].sort((a, b) => b.points - a.points); }

  // ── ALERTS ────────────────────────────────────────────
  async function getAlerts() { return await req('GET', '/alerts') || DATA.alerts; }
  async function markAlertRead(id) { return await req('PATCH', `/alerts/${id}/read`); }

  // ── OPENROUTER AI — DATA EXTRACTION ───────────────────────
  async function geminiExtract(rawText) {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GEMINI_API_KEY}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'VolunteerOS',
      },
      body: JSON.stringify({
        model: 'openrouter/auto',
        messages: [
          {
            role: 'system',
            content: `You are the Gemini 2.0 Flash AI extraction engine for VolunteerOS — a platform connecting NGOs and volunteers in rural Bihar, India.

Extract all community needs from raw field data (WhatsApp messages, field reports, survey notes — any format).

Return ONLY a valid JSON array. No markdown, no backticks, no explanation. Each item must have:
{
  "title": "short clear title (max 10 words)",
  "category": "Healthcare | Education | Food Security | Livelihood | Disaster Relief",
  "priority": "Critical | High | Medium | Low",
  "district": "district name in Bihar",
  "families_affected": number,
  "skills_required": ["skill1", "skill2"],
  "description": "1-2 sentence clear description",
  "confidence": 0.70 to 1.00,
  "suspicious": false
}

Priority rules: Critical = immediate risk to life OR 200+ families OR disease outbreak. High = 50-200 families OR urgent basic need. Medium = <50 families. Low = non-urgent.`
          },
          {
            role: 'user',
            content: `Extract all community needs from this field data:\n\n${rawText}`
          }
        ],
        max_tokens: 1500,
        temperature: 0.1,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(`Gemini API error: ${res.status} — ${err?.error?.message || 'unknown'}`);
    }
    const data = await res.json();
    let text = data.choices?.[0]?.message?.content || '[]';
    text = text.replace(/```json|```/g, '').trim();
    return JSON.parse(text);
  }

  // ── OPENROUTER AI — VOLUNTEER MATCHING ────────────────────
  async function geminiMatch(need, volunteers) {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GEMINI_API_KEY}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'VolunteerOS',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-lite-001',
        messages: [
          {
            role: 'system',
            content: `You are the Gemini 2.0 Flash smart matching engine for VolunteerOS.

Score each volunteer for the given community need (0-100) using these WEIGHTED factors:
- Skill alignment: 35 points (use semantic understanding — "Doctor" matches "Medical Camp support")
- Geographic proximity: 25 points (same district = 25, same state = 15, elsewhere = 5)
- Availability fit: 20 points (Full-time = 20 for Critical, 15 for others; Weekends = 10; Part-time = 12)
- Trust rating: 12 points (rating/5 * 12)
- Past experience: 8 points (min(assignments/30, 1) * 8)

Return ONLY a valid JSON array, no markdown. Each item:
{
  "volunteer_id": "id string",
  "volunteer_name": "name",
  "score": integer 0-100,
  "reason": "2 sentences explaining the match score and why this volunteer is recommended"
}`
          },
          {
            role: 'user',
            content: `Need: ${JSON.stringify({ title: need.title, category: need.category, priority: need.priority, district: need.district, skills: need.skills })}

Volunteers: ${JSON.stringify(volunteers.map(v => ({ id: v.id, name: v.name, skills: v.skills, district: v.district, trust: v.trust, assignments: v.assignments, availability: v.availability })))}`
          }
        ],
        max_tokens: 1200,
        temperature: 0.1,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(`Gemini match error: ${res.status} — ${err?.error?.message || 'unknown'}`);
    }
    const data = await res.json();
    let text = data.choices?.[0]?.message?.content || '[]';
    text = text.replace(/```json|```/g, '').trim();
    return JSON.parse(text);
  }

  // Public API
  return {
    login, register, me,
    getNGOs, getNGO, verifyNGO, getNGOAnalytics,
    getVolunteers, getVolunteer, updateVolunteer, submitRating,
    getNeeds, getNeed, createNeed, updateNeedStatus, getNeedsMap,
    uploadText, getUploads,
    runMatch, confirmMatch, completeMatch, rateMatch,
    getSummary, getMapData, getLeaderboard,
    getAlerts, markAlertRead,
    geminiExtract, geminiMatch,
    setToken(t) { _token = t; },
  };
})();
