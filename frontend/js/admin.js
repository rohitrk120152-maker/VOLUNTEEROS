// ═══════════════════════════════════════════════════════════
// VolunteerOS — Admin Portal Pages
// ═══════════════════════════════════════════════════════════

const Admin = (() => {

  function mc() { return document.getElementById('main-content'); }

  // ── DASHBOARD ─────────────────────────────────────────
  function renderDashboard() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">Platform Dashboard</div>
        <div class="page-sub">God's-eye view · All NGOs · All needs · All volunteers across Bihar</div>
      </div>

      <div class="stat-row">
        <div class="stat-card">
          <div class="stat-val">4</div>
          <div class="stat-label">Registered NGOs</div>
          <div class="stat-delta up">↑ 1 pending verification</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">5</div>
          <div class="stat-label">Open Needs</div>
          <div class="stat-delta down">2 Critical · 2 High</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">5</div>
          <div class="stat-label">Active Volunteers</div>
          <div class="stat-delta up">Avg trust 4.68 ★</div>
        </div>
        <div class="stat-card">
          <div class="stat-val green">83%</div>
          <div class="stat-label">Resolution Rate</div>
          <div class="stat-delta up">↑ 4% vs last month</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">🔴 Critical & High Needs <span class="card-badge">4 active</span></div>
          ${DATA.needs
            .filter(n => (n.priority === 'Critical' || n.priority === 'High') && n.status !== 'Resolved')
            .map(n => App.renderNeedRow(n, { showNGO: true }))
            .join('')}
        </div>

        <div class="card">
          <div class="card-title">🏢 NGO Status</div>
          ${DATA.ngos.map(ng => `
            <div class="vol-row">
              <div class="vol-avatar" style="background:linear-gradient(135deg,var(--blue),var(--purple))">${ng.name[0]}</div>
              <div style="flex:1">
                <div class="vol-name">${ng.name}</div>
                <div class="vol-meta">${ng.type} · ${ng.district} · Score: <b>${ng.score}</b></div>
              </div>
              <span class="tag ${ng.status === 'Verified' ? 'tag-green' : 'tag-orange'}">${ng.status}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">📊 Need Categories Distribution</div>
        ${[['Healthcare', 42, 'prog-red'], ['Food Security', 31, 'prog-orange'], ['Education', 18, 'prog-blue'], ['Livelihood', 9, 'prog-green']].map(([cat, pct, cls]) => `
          <div class="metric-row">
            <div class="metric-label"><span>${cat}</span><span>${pct}%</span></div>
            <div class="prog-wrap"><div class="prog-fill ${cls}" style="width:${pct}%"></div></div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ── LIVE MAP ──────────────────────────────────────────
  function renderMap() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🗺️ Live Map — Bihar Districts</div>
        <div class="page-sub">All active needs and volunteers · Heatmap overlay by district</div>
      </div>

      ${App.renderMapBox(DATA.needs, DATA.volunteers)}

      <div class="card" style="margin-top:16px">
        <div class="card-title">🔥 District Heatmap — Unresolved Need Density</div>
        <div class="heatmap-grid">
          ${[
            ['Darbhanga', 9, '#ff4d6d'],
            ['Vaishali', 7, '#ff6040'],
            ['Samastipur', 6, '#ff8c42'],
            ['Muzaffarpur', 5, '#fbbf24'],
            ['Sitamarhi', 3, '#00e5a0'],
            ['Patna', 2, '#00c488'],
            ['Begusarai', 2, '#00a870'],
            ['Nalanda', 1, '#008050'],
            ['Bhojpur', 1, '#006040'],
            ['Gaya', 0, '#19213a'],
          ].map(([d, n, c]) => `
            <div class="heatmap-cell"
                 style="background:${c}22;border:1px solid ${c}44;color:${c}"
                 onclick="App.toast('${d}: ${n} open need${n !== 1 ? 's' : ''}', '${n >= 5 ? 'error' : 'success'}')">
              <div class="hc-num">${n}</div>
              <div class="hc-label">${d}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ── ALL NEEDS ─────────────────────────────────────────
  function renderNeeds() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">📋 All Community Needs</div>
        <div class="page-sub">Across all NGOs · Sorted by priority · Admin view</div>
      </div>

      <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
        <select id="filter-priority" onchange="Admin._filterNeeds()" style="width:auto">
          <option value="">All priorities</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <select id="filter-category" onchange="Admin._filterNeeds()" style="width:auto">
          <option value="">All categories</option>
          <option>Healthcare</option>
          <option>Education</option>
          <option>Food Security</option>
          <option>Livelihood</option>
        </select>
        <select id="filter-status" onchange="Admin._filterNeeds()" style="width:auto">
          <option value="">All statuses</option>
          <option>Open</option>
          <option>Matched</option>
          <option>Resolved</option>
        </select>
      </div>

      <div class="card" id="needs-list">
        ${DATA.needs.map(n => App.renderNeedRow(n, { showNGO: true })).join('')}
      </div>
    `;
  }

  function _filterNeeds() {
    const priority = document.getElementById('filter-priority')?.value;
    const category = document.getElementById('filter-category')?.value;
    const status = document.getElementById('filter-status')?.value;
    const filtered = DATA.needs.filter(n =>
      (!priority || n.priority === priority) &&
      (!category || n.category === category) &&
      (!status || n.status === status)
    );
    document.getElementById('needs-list').innerHTML =
      filtered.length ? filtered.map(n => App.renderNeedRow(n, { showNGO: true })).join('') :
      '<div class="empty-state"><div class="es-icon">🔍</div><div class="es-text">No needs match the selected filters</div></div>';
  }

  // ── NGOs ──────────────────────────────────────────────
  function renderNGOs() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🏢 Registered NGOs</div>
        <div class="page-sub">Verify registrations · Monitor impact scores · Flag suspicious data</div>
      </div>

      <div class="stat-row cols-3">
        <div class="stat-card"><div class="stat-val">3</div><div class="stat-label">Verified</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--amber)">1</div><div class="stat-label">Pending Verification</div></div>
        <div class="stat-card"><div class="stat-val">0</div><div class="stat-label">Flagged</div></div>
      </div>

      <div id="ngo-list">
        ${DATA.ngos.map(ng => _renderNGOCard(ng)).join('')}
      </div>
    `;
  }

  function _renderNGOCard(ng) {
    return `
      <div class="card" id="ngo-card-${ng.id}" style="margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div class="vol-avatar" style="width:44px;height:44px;font-size:17px;background:linear-gradient(135deg,var(--blue),var(--purple))">${ng.name[0]}</div>
          <div style="flex:1">
            <div style="font-size:15px;font-weight:500">${ng.name}</div>
            <div style="font-size:12px;color:var(--t2)">${ng.type} · ${ng.district}, Bihar · Reg: ${ng.reg}</div>
            <div style="font-size:12px;color:var(--t2)">📧 ${ng.email} · 📞 ${ng.contact}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <span class="tag ${ng.status === 'Verified' ? 'tag-green' : 'tag-orange'}">${ng.status}</span>
            ${ng.status === 'Pending' ? `<button class="btn btn-primary btn-sm" onclick="Admin._verifyNGO('${ng.id}')">✓ Verify</button>` : ''}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
          ${[
            ['Needs', ng.needs],
            ['Resolved', ng.resolved],
            ['Volunteers', ng.volunteers_matched],
            ['Score', ng.score],
          ].map(([l, v]) => `
            <div style="text-align:center;background:var(--bg4);border-radius:8px;padding:10px">
              <div style="font-size:18px;font-weight:600;${l === 'Score' ? 'color:var(--green)' : ''}">${v}${l === 'Score' ? '' : ''}</div>
              <div style="font-size:11px;color:var(--t2)">${l}</div>
            </div>
          `).join('')}
        </div>
      </div>`;
  }

  function _verifyNGO(id) {
    const ng = DATA.ngos.find(n => n.id === id);
    if (ng) {
      ng.status = 'Verified';
      document.getElementById('ngo-list').innerHTML = DATA.ngos.map(n => _renderNGOCard(n)).join('');
      App.toast(`✅ ${ng.name} verified successfully`);
    }
  }

  // ── VOLUNTEERS ────────────────────────────────────────
  function renderVolunteers() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">👥 Volunteers</div>
        <div class="page-sub">All registered volunteers · Skills · Trust ratings · Impact points</div>
      </div>

      <div style="display:flex;gap:10px;margin-bottom:16px">
        <select id="filter-vol-district" style="width:auto" onchange="Admin._filterVols()">
          <option value="">All districts</option>
          ${[...new Set(DATA.volunteers.map(v => v.district))].map(d => `<option>${d}</option>`).join('')}
        </select>
        <select id="filter-vol-avail" style="width:auto" onchange="Admin._filterVols()">
          <option value="">All availability</option>
          <option>Full-time</option>
          <option>Part-time</option>
          <option>Weekends</option>
        </select>
      </div>

      <div id="vol-list">
        ${DATA.volunteers.map(v => `<div class="card" style="margin-bottom:10px">${App.renderVolRow(v)}</div>`).join('')}
      </div>
    `;
  }

  function _filterVols() {
    const dist = document.getElementById('filter-vol-district')?.value;
    const avail = document.getElementById('filter-vol-avail')?.value;
    const filtered = DATA.volunteers.filter(v =>
      (!dist || v.district === dist) &&
      (!avail || v.availability === avail)
    );
    document.getElementById('vol-list').innerHTML =
      filtered.map(v => `<div class="card" style="margin-bottom:10px">${App.renderVolRow(v)}</div>`).join('') ||
      '<div class="empty-state"><div class="es-icon">👥</div><div class="es-text">No volunteers match the filter</div></div>';
  }

  // ── ANALYTICS ─────────────────────────────────────────
  function renderAnalytics() {
    const sorted = [...DATA.volunteers].sort((a, b) => b.points - a.points);
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">📈 Platform Analytics</div>
        <div class="page-sub">Performance metrics · SDG alignment · Volunteer leaderboard</div>
      </div>

      <div class="stat-row">
        <div class="stat-card">
          <div class="stat-val">1,285</div>
          <div class="stat-label">Families reached</div>
          <div class="stat-delta up">↑ 18% this month</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">0.91</div>
          <div class="stat-label">Avg AI confidence</div>
          <div class="stat-delta up">Extraction quality</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">4.68★</div>
          <div class="stat-label">Avg volunteer rating</div>
        </div>
        <div class="stat-card">
          <div class="stat-val green">4.2h</div>
          <div class="stat-label">Avg response time</div>
          <div class="stat-delta up">↓ Down from 48h</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">🎯 SDG Impact Metrics</div>
          ${[
            ['SDG 1 – No Poverty', 78, 'prog-green'],
            ['SDG 3 – Good Health', 92, 'prog-green'],
            ['SDG 4 – Quality Education', 65, 'prog-blue'],
            ['SDG 10 – Reduced Inequalities', 71, 'prog-green'],
            ['SDG 17 – Partnerships', 84, 'prog-green'],
          ].map(([s, v, cls]) => `
            <div class="metric-row">
              <div class="metric-label"><span>${s}</span><span>${v}%</span></div>
              <div class="prog-wrap"><div class="prog-fill ${cls}" style="width:${v}%"></div></div>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <div class="card-title">🏆 Volunteer Leaderboard</div>
          ${sorted.map((v, i) => `
            <div class="vol-row">
              <div style="font-size:18px;width:26px;flex-shrink:0;${i < 3 ? 'color:var(--amber)' : 'color:var(--t3)'}">
                ${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
              </div>
              <div style="flex:1">
                <div class="vol-name" style="font-size:13px">${v.name}</div>
                <div class="vol-meta">${v.district} · ${v.assignments} assignments</div>
              </div>
              <div style="font-size:14px;font-weight:600;color:var(--green)">${v.points} pts</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">📅 Monthly Resolution Trend</div>
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;align-items:end;height:100px">
          ${[['Nov', 62], ['Dec', 58], ['Jan', 71], ['Feb', 75], ['Mar', 80], ['Apr', 83]].map(([m, v]) => `
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
              <div style="font-size:12px;color:var(--t2);font-weight:500">${v}%</div>
              <div style="background:linear-gradient(180deg,var(--green),var(--teal));border-radius:4px 4px 0 0;width:100%;height:${v}px;opacity:0.7"></div>
              <div style="font-size:11px;color:var(--t3)">${m}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ── AUDIT LOG ─────────────────────────────────────────
  function renderAudit() {
    mc().innerHTML = `
      <div class="page-header">
        <div class="page-title">🔐 Immutable Audit Log</div>
        <div class="page-sub">Every database write · AES-256 encrypted · Google Cloud KMS · TLS 1.3</div>
      </div>

      <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
        <div class="lbadge">🔐 AES-256 Firestore encryption</div>
        <div class="lbadge">🔑 Google Cloud KMS keys</div>
        <div class="lbadge">🛡️ TLS 1.3 all traffic</div>
        <div class="lbadge">📋 ${DATA.auditLog.length} recent operations</div>
      </div>

      <div class="card">
        <div class="scrollable">
          <div class="audit-row audit-head">
            <span>Time</span><span>Operation</span><span>User</span><span>Reference</span><span>Encryption</span>
          </div>
          ${DATA.auditLog.map(op => `
            <div class="audit-row">
              <span style="color:var(--t2)">${op.time}</span>
              <span class="audit-op">${op.op}</span>
              <span style="font-size:11px;color:var(--t1)">${op.user}</span>
              <span class="audit-ref">${op.ref}</span>
              <span class="audit-enc">${op.enc}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">🔒 Encryption Architecture</div>
        <div class="grid-2">
          <div>
            <div style="font-size:13px;color:var(--t2);line-height:1.7">
              Every record written to Firestore is encrypted with AES-256 before storage.
              Encryption keys are managed by <strong style="color:var(--t1)">Google Cloud KMS</strong> in the asia-south1 region.
              All API traffic runs over <strong style="color:var(--t1)">TLS 1.3</strong>.
              The audit log itself is immutable — deletion is disabled at the Firestore rules level.
            </div>
          </div>
          <div>
            ${[
              ['Database encryption', 'AES-256', 'tag-green'],
              ['Key management', 'Cloud KMS', 'tag-blue'],
              ['Transport security', 'TLS 1.3', 'tag-green'],
              ['Auth tokens', 'Firebase JWT', 'tag-blue'],
              ['Role isolation', 'Firestore Rules', 'tag-green'],
            ].map(([l, v, cls]) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--b1)">
                <span style="font-size:13px;color:var(--t2)">${l}</span>
                <span class="tag ${cls}">${v}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // Public
  return {
    renderDashboard,
    renderMap,
    renderNeeds,
    renderNGOs,
    renderVolunteers,
    renderAnalytics,
    renderAudit,
    _filterNeeds,
    _filterVols,
    _verifyNGO,
  };
})();
