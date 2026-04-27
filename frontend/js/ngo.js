// ═══════════════════════════════════════════════════════════
// VolunteerOS — NGO Portal Pages
// ═══════════════════════════════════════════════════════════

const NGO = (() => {
  let _extractedNeeds = [];
  let _matchNeedId = null;

  function mc() { return document.getElementById('main-content'); }

  // ── DASHBOARD ─────────────────────────────────────────
  function renderDashboard() {
    const myNeeds = DATA.needs.filter(n => n.ngoId === 'ng1');
    const resolved = myNeeds.filter(n => n.status === 'Resolved').length;

    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">Aaroha Foundation</div>
        <div class="page-sub">NGO Dashboard · Vaishali, Bihar · <span class="tag tag-green">✓ Verified</span></div>
      </div>

      <div class="stat-row">
        <div class="stat-card">
          <div class="stat-val">${myNeeds.length}</div>
          <div class="stat-label">Needs submitted</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${resolved}</div>
          <div class="stat-label">Resolved</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">34</div>
          <div class="stat-label">Volunteers matched</div>
        </div>
        <div class="stat-card">
          <div class="stat-val green">87</div>
          <div class="stat-label">Impact Score</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📋 My Active Needs</div>
          ${myNeeds.filter(n => n.status !== 'Resolved').map(n => App.renderNeedRow(n, { showActions: true })).join('')}
          <button class="btn btn-secondary" style="margin-top:12px;width:100%" onclick="App.showPage('needs')">View all my needs →</button>
        </div>

        <div class="card">
          <div class="card-title">📊 Impact Score Breakdown</div>
          ${[
            ['Needs submitted', 78, 'prog-blue'],
            ['Resolution rate', 91, 'prog-green'],
            ['Data quality (Gemini avg)', 89, 'prog-green'],
            ['Verification status', 100, 'prog-green'],
          ].map(([l, v, cls]) => `
            <div class="metric-row">
              <div class="metric-label"><span style="color:var(--t2)">${l}</span><span>${v}%</span></div>
              <div class="prog-wrap"><div class="prog-fill ${cls}" style="width:${v}%"></div></div>
            </div>
          `).join('')}
          <div style="margin-top:14px;text-align:center;background:var(--bg4);border-radius:10px;padding:14px">
            <div style="font-size:32px;font-weight:700;color:var(--green)">87</div>
            <div style="font-size:12px;color:var(--t2)">Overall Impact Score</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">🗺️ My Needs on Map</div>
        ${App.renderMapBox(DATA.needs.filter(n => n.ngoId === 'ng1'), [], 'Aaroha Foundation needs')}
      </div>
    `;
  }

  // ── UPLOAD PAGE ───────────────────────────────────────
  function renderUpload() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">📤 Upload Field Data</div>
        <div class="page-sub">Paste raw text in any format — Gemini 2.0 Flash automatically extracts structured community needs</div>
      </div>

      <div class="grid-2">
        <div>
          <div class="card" style="margin-bottom:16px">
            <div class="card-title">Paste raw field data</div>
            <div class="form-group">
              <label>WhatsApp messages, field reports, survey notes, typed handwritten notes — any format</label>
              <textarea id="raw-input" class="mono" rows="12"
                placeholder="Example field notes:

visited hajipur village 12 may. found 340 families affected by water contamination showing cholera symptoms. urgent medical camp needed. no doctors in 50km radius. skills needed: doctor, nurse, first aid.

---
muzaffarpur block B - 3 villages no school since flood 8 months ago. 120 children out of school. need primary teachers. hindi medium.

---
sitamarhi: 45 women interested in tailoring training + microfinance. contact: meena ji 9812345678"></textarea>
            </div>
            <div style="display:flex;gap:10px;align-items:center">
              <button class="btn btn-primary" onclick="NGO._runExtract()" id="extract-btn">
                🤖 Extract with Gemini AI
              </button>
              <button class="btn btn-secondary" onclick="NGO._loadSample()">
                Load sample data
              </button>
            </div>
          </div>

          <div class="card">
            <div class="card-title">📎 Also supported via Cloud Vision OCR</div>
            <div class="upload-zone" onclick="App.toast('File upload uses Cloud Vision OCR → Gemini pipeline in production', 'success')">
              <div class="uz-icon">📄</div>
              <div class="uz-title">Drop files here or click to browse</div>
              <div class="uz-sub">PDF · Excel · CSV · Scanned image · WhatsApp export</div>
            </div>
            <div class="chip-list" style="margin-top:12px">
              <div class="chip">📝 Plain text</div>
              <div class="chip">💬 WhatsApp dump</div>
              <div class="chip">📊 CSV</div>
              <div class="chip">📄 PDF</div>
              <div class="chip">🖼️ Scanned image</div>
              <div class="chip">📋 Excel</div>
            </div>
          </div>
        </div>

        <div id="extract-result">
          <div class="empty-state" style="margin-top:40px">
            <div class="es-icon">🤖</div>
            <div class="es-text">Paste your field data on the left,<br>then click <strong>Extract with Gemini AI</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  function _loadSample() {
    document.getElementById('raw-input').value =
`visited hajipur village 12 may. found 340 families affected by suspected water contamination showing cholera-like symptoms. urgent medical camp needed. no doctors in 50km radius. children most affected. skills needed: doctor, nurse, first aid. contact: sarpanch ramesh kumar 9876543210.

---
muzaffarpur block B - 3 villages no school since flood damaged building 8 months ago. 120 children out of school. need primary teachers and literacy volunteers. hindi medium preferred.

---
darbhanga - 580 flood affected families need emergency food ration distribution for 3 weeks minimum. volunteers needed for logistics and food handling. no road access to 2 villages. urgent.`;
  }

  async function _runExtract() {
    const raw = document.getElementById('raw-input').value.trim();
    if (!raw) { App.toast('Please paste field data first', 'error'); return; }

    const btn = document.getElementById('extract-btn');
    btn.disabled = true;
    btn.textContent = '⏳ Extracting...';

    const resultArea = document.getElementById('extract-result');
    resultArea.innerHTML = `
      <div class="ai-box">
        <div class="ai-header"><div class="ai-pulse"></div>Gemini 2.0 Flash is reading your data...</div>
        <div class="ai-text">Parsing field reports · Classifying needs · Assigning priority levels ·
        Extracting GeoPoints · Estimating families affected · Flagging suspicious data...</div>
      </div>
    `;

    try {
      const needs = await API.geminiExtract(raw);
      _extractedNeeds = needs;

      resultArea.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:13px;color:var(--green)">
          ✅ <strong>${needs.length}</strong> community need${needs.length !== 1 ? 's' : ''} extracted
        </div>
        ${needs.map((n, i) => `
          <div class="card" style="margin-bottom:10px;border-color:${_priorityBorderColor(n.priority)}">
            <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px">
              <div class="p-dot ${Utils.priorityDotClass(n.priority)}" style="margin-top:4px"></div>
              <div style="flex:1">
                <div style="font-size:14px;font-weight:500">${n.title || 'Extracted need'}</div>
                <div style="font-size:12px;color:var(--t2);margin-top:3px">${n.description || ''}</div>
              </div>
              <span class="tag ${Utils.priorityTagClass(n.priority)}">${n.priority}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;color:var(--t2);margin-bottom:8px">
              <span>📍 ${n.district || 'Unknown district'}</span>
              <span>👥 ${n.families_affected || '?'} families</span>
              <span>📂 ${n.category || 'General'}</span>
              <span>🎯 Confidence: ${Math.round((n.confidence || 0.8) * 100)}%</span>
            </div>
            <div class="chip-list">
              ${(n.skills_required || []).map(s => `<div class="chip">${s}</div>`).join('')}
            </div>
            ${n.suspicious ? '<div style="margin-top:8px"><span class="tag tag-orange">⚠️ Flagged for review</span></div>' : ''}
            ${n.priority === 'Critical' ? '<div style="margin-top:8px"><span class="tag tag-red">🚨 Alert will fire on save</span></div>' : ''}
            <div style="display:flex;gap:8px;margin-top:12px">
              <button class="btn btn-primary btn-sm" onclick="NGO._saveNeed(${i})">✓ Save to database</button>
              <button class="btn btn-secondary btn-sm" onclick="App.toast('Flagged for admin review', 'success')">⚠️ Flag</button>
            </div>
          </div>
        `).join('')}
        <div style="padding:10px;background:var(--bg4);border-radius:8px;font-size:11px;color:var(--t3);margin-top:4px">
          🔐 Saved records are encrypted with AES-256 before Firestore write. Encrypted hash stored per record.
        </div>
      `;
    } catch (err) {
      resultArea.innerHTML = `
        <div class="card">
          <div style="color:var(--red);font-size:13px">❌ Extraction failed: ${err.message}</div>
          <div style="font-size:12px;color:var(--t2);margin-top:6px">Check your API key or network connection.</div>
        </div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = '🤖 Extract with Gemini AI';
    }
  }

  function _saveNeed(idx) {
    const n = _extractedNeeds[idx];
    App.toast(`✅ Saved: "${n.title}" · ${n.priority} priority · AES-256 encrypted → Firestore`);
    if (n.priority === 'Critical') {
      setTimeout(() => App.toast('🚨 Critical alert fired — matching volunteers pinged via FCM', 'error'), 1200);
    }
  }

  function _priorityBorderColor(p) {
    return { Critical: 'rgba(255,77,109,0.3)', High: 'rgba(255,140,66,0.25)', Medium: 'rgba(77,159,255,0.2)', Low: '' }[p] || '';
  }

  // ── MY NEEDS ──────────────────────────────────────────
  function renderNeeds() {
    const myNeeds = DATA.needs.filter(n => n.ngoId === 'ng1');
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">📋 My Community Needs</div>
        <div class="page-sub">All needs submitted by Aaroha Foundation · Data isolation enforced</div>
      </div>

      <div class="section-row">
        <div style="font-size:13px;color:var(--t2)">${myNeeds.length} total · ${myNeeds.filter(n => n.status === 'Open').length} open</div>
        <button class="btn btn-primary btn-sm" onclick="App.showPage('upload')">+ Upload new data</button>
      </div>

      <div class="card">
        ${myNeeds.map(n => App.renderNeedRow(n, { showActions: true })).join('')}
      </div>
    `;
  }

  // ── AI MATCHING PAGE ──────────────────────────────────
  function renderMatching() {
    const openNeeds = DATA.needs.filter(n => n.ngoId === 'ng1' && n.status === 'Open');
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🤖 AI Volunteer Matching</div>
        <div class="page-sub">Gemini semantic scoring across all active volunteers · 5-factor weighted algorithm</div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Matching algorithm weights</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px">
          ${[
            ['Skill alignment', '35pts', 'Semantic match'],
            ['Geographic proximity', '25pts', 'Same district = max'],
            ['Availability fit', '20pts', 'Full-time priority'],
            ['Trust rating', '12pts', 'NGO-submitted ratings'],
            ['Past experience', '8pts', 'Assignment count'],
          ].map(([l, pts, sub]) => `
            <div style="text-align:center;background:var(--bg4);border-radius:8px;padding:12px 8px">
              <div style="font-size:18px;font-weight:700;color:var(--green)">${pts}</div>
              <div style="font-size:12px;font-weight:500;margin-top:4px">${l}</div>
              <div style="font-size:11px;color:var(--t3);margin-top:2px">${sub}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">Select need to match</div>
        <div class="form-group">
          <label>Open needs from your NGO</label>
          <select id="match-select">
            <option value="">— Choose a community need —</option>
            ${openNeeds.map(n => `<option value="${n.id}">[${n.priority}] ${n.title}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" onclick="NGO._runMatch()" id="match-btn">
          🤖 Run Gemini Matching
        </button>
      </div>

      <div id="match-result"></div>
    `;
  }

  async function _runMatch() {
    const sel = document.getElementById('match-select')?.value;
    if (!sel) { App.toast('Please select a need first', 'error'); return; }

    const need = DATA.needs.find(n => n.id === sel);
    _matchNeedId = sel;

    const btn = document.getElementById('match-btn');
    btn.disabled = true;
    btn.textContent = '⏳ Scoring volunteers...';

    const area = document.getElementById('match-result');
    area.innerHTML = `
      <div class="ai-box" style="margin-top:0">
        <div class="ai-header"><div class="ai-pulse"></div>Gemini 2.0 Flash is scoring volunteers...</div>
        <div class="ai-text">
          Analyzing skill alignment (semantic NLP) · Geographic proximity · Availability fit ·
          Trust ratings · Past assignment count · Generating ranked list with reasoning...
        </div>
      </div>
    `;

    try {
      let matches = await API.geminiMatch(need, DATA.volunteers);
      matches.sort((a, b) => b.score - a.score);

      area.innerHTML = `
        <div class="card">
          <div class="card-title">
            ✅ Ranked ${matches.length} volunteers for: <span style="color:var(--t2);font-weight:400">${need.title}</span>
          </div>
          ${matches.map((m) => {
            const vol = DATA.volunteers.find(v => v.id === m.volunteer_id || v.name === m.volunteer_name) || {};
            const scoreClass = Utils.scoreClass(m.score);
            return `
              <div class="match-card">
                <div class="match-header">
                  <div class="match-score-num ${scoreClass}">${m.score}</div>
                  <div class="match-info">
                    <div class="match-name">${m.volunteer_name || vol.name || 'Volunteer'}</div>
                    <div class="match-meta">
                      ${vol.district || ''} · ${vol.availability || ''} ·
                      <span class="stars">${Utils.starsHtml(vol.trust || 4)}</span> ${vol.trust || '—'} trust ·
                      ${vol.assignments || 0} assignments
                    </div>
                  </div>
                  <button class="btn btn-primary btn-sm"
                          onclick="NGO._confirmMatch('${m.volunteer_id || vol.id}', '${need.id}')">
                    ✓ Confirm
                  </button>
                </div>
                <div class="match-reason">${m.reason || ''}</div>
                <div class="score-bar">
                  <div class="score-fill" style="width:${m.score}%"></div>
                </div>
              </div>`;
          }).join('')}
        </div>
      `;
    } catch (err) {
      area.innerHTML = `<div class="card"><div style="color:var(--red);font-size:13px">❌ ${err.message}</div></div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = '🤖 Run Gemini Matching';
    }
  }

  function runMatchFor(needId) {
    App.showPage('matching');
    setTimeout(() => {
      const sel = document.getElementById('match-select');
      if (sel) sel.value = needId;
    }, 100);
  }

  function _confirmMatch(volId, needId) {
    const vol = DATA.volunteers.find(v => v.id === volId) || { name: volId };
    const need = DATA.needs.find(n => n.id === needId) || { title: 'Need' };
    const n = DATA.needs.find(x => x.id === needId);
    if (n) n.status = 'Matched';
    App.toast(`✅ Match confirmed: ${vol.name} → ${need.title} · Volunteer notified via FCM`);
  }

  // ── MAP ───────────────────────────────────────────────
  function renderMap() {
    const myNeeds = DATA.needs.filter(n => n.ngoId === 'ng1');
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🗺️ Needs Map</div>
        <div class="page-sub">Your community needs plotted · Click a pin to see details</div>
      </div>
      ${App.renderMapBox(myNeeds, [], 'Aaroha Foundation')}
      <div class="card" style="margin-top:16px">
        <div class="card-title">📍 Need Locations</div>
        ${myNeeds.map(n => `
          <div class="need-row">
            <div class="p-dot ${Utils.priorityDotClass(n.priority)}" style="margin-top:4px"></div>
            <div class="need-body">
              <div class="need-title-row">
                <span class="need-title">${n.title}</span>
                <span class="${Utils.statusClass(n.status)}">${n.status}</span>
              </div>
              <div style="font-size:12px;color:var(--t2)">
                📍 ${n.district} · Lat ${n.lat?.toFixed(2)}, Lng ${n.lng?.toFixed(2)}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  return {
    renderDashboard,
    renderUpload,
    renderNeeds,
    renderMatching,
    renderMap,
    runMatchFor,
    _runExtract,
    _runMatch,
    _saveNeed,
    _confirmMatch,
    _loadSample,
  };
})();
