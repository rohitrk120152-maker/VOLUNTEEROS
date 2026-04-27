// ═══════════════════════════════════════════════════════════
// VolunteerOS — Volunteer Portal Pages
// ═══════════════════════════════════════════════════════════

const Vol = (() => {
  const ME = DATA.volunteers[0]; // Dr. Priya Sharma (demo user)

  function mc() { return document.getElementById('main-content'); }

  // ── DASHBOARD ─────────────────────────────────────────
  function renderDashboard() {
    const nearbyNeeds = DATA.needs.filter(n =>
      n.district === ME.district && n.status !== 'Resolved'
    );
    const skillMatches = DATA.needs.filter(n =>
      n.status === 'Open' &&
      n.skills.some(s => ME.skills.some(ms => ms.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(ms.toLowerCase())))
    );

    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">Welcome, ${ME.name}</div>
        <div class="page-sub">Volunteer Dashboard · ${ME.district}, Bihar · <span class="stars">${Utils.starsHtml(ME.trust)}</span> ${ME.trust} trust rating</div>
      </div>

      <div class="impact-callout">
        <div class="ic-icon">⚡</div>
        <div>
          <div class="ic-val">${ME.points} Impact Points</div>
          <div class="ic-label">${ME.assignments} assignments × ${ME.trust}× multiplier · Rank #2 in ${ME.district}</div>
        </div>
        <div style="margin-left:auto;text-align:right">
          <div style="font-size:12px;color:var(--t2)">Next milestone</div>
          <div style="font-size:14px;font-weight:500;color:var(--green)">350 pts →</div>
          <div class="prog-wrap" style="width:120px;margin-top:4px">
            <div class="prog-fill prog-green" style="width:${(ME.points / 350) * 100}%"></div>
          </div>
        </div>
      </div>

      <div class="stat-row">
        <div class="stat-card">
          <div class="stat-val">${nearbyNeeds.length}</div>
          <div class="stat-label">Open needs near you</div>
          <div class="stat-delta up">${ME.district} district</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${skillMatches.length}</div>
          <div class="stat-label">Skill matches</div>
          <div class="stat-delta up">${ME.skills.slice(0, 2).join(' · ')}</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${ME.assignments}</div>
          <div class="stat-label">Total assignments done</div>
        </div>
        <div class="stat-card">
          <div class="stat-val green">${ME.trust}</div>
          <div class="stat-label">Trust rating</div>
          <div class="stat-delta up">Top 5% in Bihar</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📍 Needs near ${ME.district} <span class="card-badge">${nearbyNeeds.length} open</span></div>
          ${nearbyNeeds.length
            ? nearbyNeeds.slice(0, 3).map(n => App.renderNeedRow(n, { showVolunteerBtn: true })).join('')
            : '<div class="empty-state"><div class="es-icon">✅</div><div class="es-text">No open needs in your district</div></div>'
          }
          <button class="btn btn-secondary" style="margin-top:12px;width:100%" onclick="App.showPage('browse')">Browse all needs →</button>
        </div>

        <div class="card">
          <div class="card-title">🗺️ Needs near you</div>
          ${App.renderMapBox(nearbyNeeds, [ME], 'Your area')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">🔔 Recent Alerts</div>
        ${DATA.alerts.slice(0, 2).map(a => `
          <div class="alert-item" style="margin-bottom:8px">
            <div class="alert-icon ${a.cls}">${a.icon}</div>
            <div class="alert-body">
              <div class="alert-title">${a.title}</div>
              <div class="alert-meta">${a.meta}</div>
              <div class="alert-time">${a.time}</div>
            </div>
            <span class="tag ${a.tagCls}">${a.tag}</span>
          </div>
        `).join('')}
        <button class="btn btn-secondary btn-sm" style="margin-top:4px" onclick="App.showPage('alerts')">View all alerts →</button>
      </div>
    `;
  }

  // ── BROWSE NEEDS ──────────────────────────────────────
  function renderBrowse() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🔍 Browse Community Needs</div>
        <div class="page-sub">All open needs across Bihar — sorted by urgency</div>
      </div>

      <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
        <select id="filter-cat" style="width:auto" onchange="Vol._filterBrowse()">
          <option value="">All categories</option>
          <option>Healthcare</option>
          <option>Education</option>
          <option>Food Security</option>
          <option>Livelihood</option>
          <option>Disaster Relief</option>
        </select>
        <select id="filter-dist" style="width:auto" onchange="Vol._filterBrowse()">
          <option value="">All districts</option>
          ${[...new Set(DATA.needs.map(n => n.district))].map(d => `<option>${d}</option>`).join('')}
        </select>
        <select id="filter-pri" style="width:auto" onchange="Vol._filterBrowse()">
          <option value="">All priorities</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
      </div>

      <div class="card" id="browse-list">
        ${DATA.needs.filter(n => n.status !== 'Resolved').map(n => App.renderNeedRow(n, { showVolunteerBtn: true, showNGO: true })).join('')}
      </div>
    `;
  }

  function _filterBrowse() {
    const cat  = document.getElementById('filter-cat')?.value;
    const dist = document.getElementById('filter-dist')?.value;
    const pri  = document.getElementById('filter-pri')?.value;
    const filtered = DATA.needs.filter(n =>
      n.status !== 'Resolved' &&
      (!cat  || n.category === cat) &&
      (!dist || n.district === dist) &&
      (!pri  || n.priority === pri)
    );
    document.getElementById('browse-list').innerHTML =
      filtered.length
        ? filtered.map(n => App.renderNeedRow(n, { showVolunteerBtn: true, showNGO: true })).join('')
        : '<div class="empty-state"><div class="es-icon">🔍</div><div class="es-text">No needs match your filters</div></div>';
  }

  function volunteerFor(needId) {
    const need = DATA.needs.find(n => n.id === needId);
    if (!need) return;
    need.status = 'Matched';
    App.toast(`✅ Volunteered for: "${need.title}" · NGO coordinator notified`);
    setTimeout(() => App.toast('⚡ +10 Impact Points added (pending completion)', 'success'), 1400);
    renderBrowse();
  }

  // ── MY ASSIGNMENTS ────────────────────────────────────
  function renderAssignments() {
    // Demo: show first 2 needs as assignments
    const assigned = DATA.needs.filter(n => n.status === 'Matched' || (n.ngoId === 'ng1' && n.status !== 'Resolved')).slice(0, 2);

    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">📌 My Assignments</div>
        <div class="page-sub">All community needs you have committed to</div>
      </div>

      ${assigned.length === 0 ? `
        <div class="empty-state">
          <div class="es-icon">📌</div>
          <div class="es-text">No active assignments yet.<br>Browse needs to get started.</div>
          <button class="btn btn-primary" style="margin-top:16px" onclick="App.showPage('browse')">Browse needs</button>
        </div>
      ` : `
        <div class="card">
          ${assigned.map((n, i) => `
            <div class="need-row" style="align-items:flex-start;padding:16px 0">
              <div class="p-dot ${Utils.priorityDotClass(n.priority)}" style="margin-top:4px"></div>
              <div class="need-body">
                <div class="need-title-row">
                  <span class="need-title">${n.title}</span>
                  <span class="status-matched">Active</span>
                </div>
                <div class="need-desc">${n.desc}</div>
                <div class="need-tags">
                  <span class="tag ${Utils.priorityTagClass(n.priority)}">${n.priority}</span>
                  <span class="tag tag-gray">📍 ${n.district}</span>
                  <span class="tag tag-gray">📂 ${n.category}</span>
                  <span class="tag tag-gray">👥 ${n.families} families</span>
                </div>
                <div style="margin-top:8px;font-size:12px;color:var(--t2)">
                  Match score: <strong style="color:var(--green)">${[88, 74][i] || 80}/100</strong> ·
                  Assigned: ${Utils.formatDate(n.createdAt)} ·
                  NGO: ${n.ngo}
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;flex-shrink:0">
                <button class="btn btn-primary btn-sm" onclick="Vol._markComplete('${n.id}', '${n.title}')">
                  ✓ Mark Complete
                </button>
                <button class="btn btn-secondary btn-sm" onclick="App.toast('Contact info sent to your registered email')">
                  Contact NGO
                </button>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <div class="card-title">📊 Assignment Progress</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
            <div style="text-align:center;background:var(--bg4);border-radius:8px;padding:14px">
              <div style="font-size:22px;font-weight:600">${assigned.length}</div>
              <div style="font-size:12px;color:var(--t2)">Active</div>
            </div>
            <div style="text-align:center;background:var(--bg4);border-radius:8px;padding:14px">
              <div style="font-size:22px;font-weight:600">${ME.assignments}</div>
              <div style="font-size:12px;color:var(--t2)">Completed</div>
            </div>
            <div style="text-align:center;background:var(--bg4);border-radius:8px;padding:14px">
              <div style="font-size:22px;font-weight:600;color:var(--green)">${ME.points}</div>
              <div style="font-size:12px;color:var(--t2)">Impact Points</div>
            </div>
          </div>
        </div>
      `}
    `;
  }

  function _markComplete(needId, title) {
    const need = DATA.needs.find(n => n.id === needId);
    if (need) need.status = 'Resolved';
    App.toast(`✅ "${title}" marked complete · NGO will submit your rating`);
    setTimeout(() => App.toast('⚡ +' + Math.round(10 * ME.trust) + ' Impact Points (pending NGO rating)', 'success'), 1500);
    renderAssignments();
  }

  // ── PROFILE ───────────────────────────────────────────
  function renderProfile() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">👤 My Profile</div>
        <div class="page-sub">Encrypted volunteer record · AES-256 · Google Cloud KMS</div>
      </div>

      <div class="grid-2">
        <div>
          <div class="card" style="margin-bottom:16px">
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
              <div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--green),var(--blue));display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;color:#000;flex-shrink:0">
                ${Utils.initials(ME.name)}
              </div>
              <div>
                <div style="font-size:18px;font-weight:600">${ME.name}</div>
                <div style="font-size:13px;color:var(--t2)">${ME.district}, Bihar · ${ME.availability}</div>
                <div class="stars" style="margin-top:4px">${Utils.starsHtml(ME.trust)} <span class="rating-num">${ME.trust} / 5.0</span></div>
              </div>
            </div>

            <hr class="divider">

            <div class="form-group">
              <label>Skills</label>
              <div class="chip-list">${ME.skills.map(s => `<div class="chip">${s}</div>`).join('')}</div>
            </div>

            <div class="form-group">
              <label>Languages</label>
              <div class="chip-list">${ME.langs.map(l => `<div class="chip">${l}</div>`).join('')}</div>
            </div>

            <div class="form-group">
              <label>District</label>
              <div style="font-size:14px">${ME.district}, Bihar</div>
            </div>

            <div class="form-group">
              <label>Availability</label>
              <div style="font-size:14px">${ME.availability}</div>
            </div>

            <button class="btn btn-secondary btn-sm" onclick="App.toast('Profile edit saved · Record re-encrypted')">
              ✏️ Edit Profile
            </button>
          </div>

          <div class="impact-callout">
            <div class="ic-icon">⚡</div>
            <div>
              <div class="ic-val">${ME.points} pts</div>
              <div class="ic-label">${ME.assignments} assignments × ${ME.trust}× trust multiplier</div>
            </div>
          </div>

          <div class="card" style="margin-top:16px">
            <div class="card-title">🔐 Encryption Info</div>
            <div style="font-size:12px;color:var(--t2);line-height:1.7">
              Your volunteer record is encrypted with <strong style="color:var(--t1)">AES-256</strong> before storage in Firebase Firestore.
              Encryption keys managed by <strong style="color:var(--t1)">Google Cloud KMS</strong> (asia-south1).
              All API traffic secured with <strong style="color:var(--t1)">TLS 1.3</strong>.
            </div>
            <div style="margin-top:8px;font-size:11px;font-family:'DM Mono',monospace;color:var(--t3);word-break:break-all">
              Record hash: AES256::f3a9b2c1d4e5f6a7b8c9d0e1f2a3b4c5...
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">⭐ Rating History <span class="card-badge">${ME.ratingHistory.length} ratings</span></div>
          <div class="scrollable">
            ${ME.ratingHistory.map(r => `
              <div class="vol-row" style="align-items:flex-start;padding:14px 0">
                <div style="flex:1">
                  <div class="vol-name" style="font-size:13px">${r.need}</div>
                  <div class="vol-meta">${r.ngo}</div>
                  <div style="font-size:12px;color:var(--t2);margin-top:4px;font-style:italic">"${r.comment}"</div>
                </div>
                <div style="text-align:right;flex-shrink:0">
                  <div class="stars">${Utils.starsHtml(r.rating)}</div>
                  <div style="font-size:12px;color:var(--t2);margin-top:2px">${r.rating}.0 / 5</div>
                </div>
              </div>
            `).join('')}
          </div>

          <hr class="divider">

          <div class="card-title" style="margin-top:4px">📊 Trust Score Trend</div>
          <div style="display:flex;align-items:end;gap:6px;height:80px;margin-top:8px">
            ${[4.4, 4.5, 4.6, 4.6, 4.7, 4.8, 4.8].map((v, i) => `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
                <div style="font-size:9px;color:var(--t3)">${v}</div>
                <div style="width:100%;background:linear-gradient(180deg,var(--green),var(--teal));border-radius:3px 3px 0 0;height:${(v - 4.0) / 1.0 * 60}px;opacity:${0.5 + i * 0.07}"></div>
              </div>
            `).join('')}
          </div>
          <div style="font-size:11px;color:var(--t3);text-align:center;margin-top:6px">Last 7 assignments · Trust score improving</div>

          <hr class="divider">

          <div style="background:var(--bg4);border-radius:8px;padding:12px;font-size:13px;color:var(--t2)">
            💡 Your trust rating of <strong style="color:var(--green)">${ME.trust}</strong> places you in the
            <strong style="color:var(--t1)">top 5%</strong> of volunteers in Bihar.
            Higher trust = higher ranking in Gemini matching = more assignments.
          </div>
        </div>
      </div>
    `;
  }

  return {
    renderDashboard,
    renderBrowse,
    renderAssignments,
    renderProfile,
    volunteerFor,
    _filterBrowse,
    _markComplete,
  };
})();
