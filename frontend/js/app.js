// ═══════════════════════════════════════════════════════════
// VolunteerOS — App Shell & Navigation
// ═══════════════════════════════════════════════════════════

const App = (() => {
  let currentRole = null;
  let currentPage = null;

  const ROLE_INFO = {
    admin:     { label: 'Platform Admin', avatar: 'AD', badge: '<b>Admin</b>' },
    ngo:       { label: 'Aaroha Foundation · Vaishali', avatar: 'AF', badge: '<b>NGO</b> · Aaroha Foundation' },
    volunteer: { label: 'Dr. Priya Sharma · Vaishali', avatar: 'PS', badge: '<b>Volunteer</b> · Dr. Priya Sharma' },
  };

  const SIDEBARS = {
    admin: [
      { section: 'Overview' },
      { id: 'dashboard',  icon: '📊', label: 'Dashboard' },
      { id: 'map',        icon: '🗺️', label: 'Live Map' },
      { section: 'Management' },
      { id: 'needs',      icon: '📋', label: 'All Needs' },
      { id: 'ngos',       icon: '🏢', label: 'NGOs' },
      { id: 'volunteers', icon: '👥', label: 'Volunteers' },
      { section: 'Reports' },
      { id: 'analytics',  icon: '📈', label: 'Analytics' },
      { id: 'audit',      icon: '🔐', label: 'Audit Log' },
    ],
    ngo: [
      { section: 'Overview' },
      { id: 'dashboard',  icon: '📊', label: 'Dashboard' },
      { section: 'Operations' },
      { id: 'upload',     icon: '📤', label: 'Upload Data' },
      { id: 'needs',      icon: '📋', label: 'My Needs' },
      { id: 'matching',   icon: '🤖', label: 'AI Matching' },
      { section: 'Visualization' },
      { id: 'map',        icon: '🗺️', label: 'Needs Map' },
    ],
    volunteer: [
      { section: 'Overview' },
      { id: 'dashboard',    icon: '📊', label: 'Dashboard' },
      { section: 'Needs' },
      { id: 'browse',       icon: '🔍', label: 'Browse Needs' },
      { id: 'assignments',  icon: '📌', label: 'My Assignments' },
      { section: 'Account' },
      { id: 'profile',      icon: '👤', label: 'Profile' },
    ],
  };

  // ── ENTER PORTAL ──────────────────────────────────────
  function enterPortal(role) {
    currentRole = role;

    document.getElementById('page-landing').classList.add('page-hidden');
    document.getElementById('page-app').classList.remove('page-hidden');

    const ri = ROLE_INFO[role];
    document.getElementById('role-pill').innerHTML = ri.badge;
    document.getElementById('avatar-btn').textContent = ri.avatar;
    document.getElementById('notif-badge').style.display = 'flex';

    _buildSidebar(role);
    showPage('dashboard');
  }

  // ── LANDING ───────────────────────────────────────────
  function goLanding() {
    currentRole = null;
    currentPage = null;
    document.getElementById('page-app').classList.add('page-hidden');
    document.getElementById('page-landing').classList.remove('page-hidden');
  }

  // ── SIDEBAR ───────────────────────────────────────────
  function _buildSidebar(role) {
    const nav = document.getElementById('sidebar-nav');
    const items = SIDEBARS[role] || [];
    nav.innerHTML = items.map(item => {
      if (item.section) {
        return `<div class="nav-section-label">${item.section}</div>`;
      }
      return `
        <button class="nav-item" id="nav-${item.id}" onclick="App.showPage('${item.id}')">
          <span class="nav-icon">${item.icon}</span>
          ${item.label}
        </button>`;
    }).join('');
  }

  // ── PAGE ROUTER ───────────────────────────────────────
  function showPage(page) {
    currentPage = page;

    // Active nav state
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const navEl = document.getElementById('nav-' + page);
    if (navEl) navEl.classList.add('active');

    // Breadcrumb
    const labelMap = {
      dashboard: 'Dashboard', map: 'Live Map', needs: 'Needs', ngos: 'NGOs',
      volunteers: 'Volunteers', analytics: 'Analytics', audit: 'Audit Log',
      upload: 'Upload Data', matching: 'AI Matching', browse: 'Browse Needs',
      assignments: 'My Assignments', profile: 'Profile', alerts: 'Alerts',
    };
    document.getElementById('topbar-breadcrumb').textContent =
      (ROLE_INFO[currentRole]?.label || '') + (labelMap[page] ? ' › ' + labelMap[page] : '');

    // Render
    const renders = {
      admin: {
        dashboard: Admin.renderDashboard,
        map: Admin.renderMap,
        needs: Admin.renderNeeds,
        ngos: Admin.renderNGOs,
        volunteers: Admin.renderVolunteers,
        analytics: Admin.renderAnalytics,
        audit: Admin.renderAudit,
        alerts: renderAlerts,
      },
      ngo: {
        dashboard: NGO.renderDashboard,
        upload: NGO.renderUpload,
        needs: NGO.renderNeeds,
        matching: NGO.renderMatching,
        map: NGO.renderMap,
        alerts: renderAlerts,
      },
      volunteer: {
        dashboard: Vol.renderDashboard,
        browse: Vol.renderBrowse,
        assignments: Vol.renderAssignments,
        profile: Vol.renderProfile,
        alerts: renderAlerts,
      },
    };

    const fn = renders[currentRole]?.[page];
    if (fn) fn();
  }

  // ── SHARED ALERTS PAGE ────────────────────────────────
  function renderAlerts() {
    const mc = document.getElementById('main-content');
    mc.innerHTML = `
      <div class="page-header">
        <div class="page-title">🔔 Alerts & Notifications</div>
        <div class="page-sub">Real-time alerts via Firebase Cloud Messaging</div>
      </div>
      ${DATA.alerts.map(a => `
        <div class="alert-item" id="alert-${a.id}" style="${a.read ? 'opacity:0.65' : ''}">
          <div class="alert-icon ${a.cls}">${a.icon}</div>
          <div class="alert-body">
            <div class="alert-title">${a.title}</div>
            <div class="alert-meta">${a.meta}</div>
            <div class="alert-time">${a.time}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <span class="tag ${a.tagCls}">${a.tag}</span>
            ${!a.read ? `<button class="btn btn-xs btn-secondary" onclick="App.markRead('${a.id}')">Mark read</button>` : ''}
          </div>
        </div>
      `).join('')}
    `;
    document.getElementById('notif-badge').style.display = 'none';
  }

  function markRead(id) {
    const a = DATA.alerts.find(x => x.id === id);
    if (a) a.read = true;
    renderAlerts();
    API.markAlertRead(id);
  }

  // ── TOAST ─────────────────────────────────────────────
  function toast(msg, type = 'success') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = `toast ${type} show`;
    setTimeout(() => el.classList.remove('show'), 3200);
  }

  // ── RENDER HELPERS (shared across portals) ────────────
  function renderNeedRow(n, opts = {}) {
    const { showNGO = false, showVolunteerBtn = false, showActions = false } = opts;
    return `
      <div class="need-row">
        <div class="p-dot ${Utils.priorityDotClass(n.priority)}" style="margin-top:4px"></div>
        <div class="need-body">
          <div class="need-title-row">
            <span class="need-title">${n.title}</span>
            <span class="${Utils.statusClass(n.status)}">${n.status}</span>
          </div>
          <div class="need-desc">${n.desc}</div>
          <div class="need-tags">
            <span class="tag ${Utils.priorityTagClass(n.priority)}">${n.priority}</span>
            <span class="tag tag-gray">📂 ${n.category}</span>
            <span class="tag tag-gray">📍 ${n.district}</span>
            <span class="tag tag-gray">👥 ${n.families} families</span>
            ${showNGO ? `<span class="tag tag-purple">${n.ngo}</span>` : ''}
            ${n.alertSent ? `<span class="tag tag-red">🔔 Alert sent</span>` : ''}
          </div>
          <div class="chip-list" style="margin-top:7px">
            ${n.skills.map(s => `<div class="chip">${s}</div>`).join('')}
          </div>
        </div>
        <div class="need-actions">
          ${showVolunteerBtn && n.status === 'Open' ? `<button class="btn btn-primary btn-sm" onclick="Vol.volunteerFor('${n.id}')">Volunteer</button>` : ''}
          ${showActions ? `
            <button class="btn btn-secondary btn-sm" onclick="NGO.runMatchFor('${n.id}')">🤖 Match</button>
          ` : ''}
        </div>
      </div>`;
  }

  function renderVolRow(v) {
    return `
      <div class="vol-row">
        <div class="vol-avatar">${Utils.initials(v.name)}</div>
        <div style="flex:1">
          <div class="vol-name">${v.name}</div>
          <div class="vol-meta">${v.district} · ${v.availability} · ${v.langs.join(', ')}</div>
          <div class="chip-list" style="margin-top:5px">${v.skills.map(s => `<div class="chip">${s}</div>`).join('')}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div class="stars">${Utils.starsHtml(v.trust)}</div>
          <div class="rating-num" style="margin-top:2px">${v.trust} / 5</div>
          <div style="font-size:11px;color:var(--t3);margin-top:2px">${v.assignments} done</div>
        </div>
      </div>
      <div class="score-bar"><div class="score-fill" style="width:${(v.trust / 5) * 100}%"></div></div>`;
  }

  function renderMapBox(needs, volunteers, title) {
    const pins = [
      ...needs.filter(n => n.lat).map(n => ({
        cls: n.priority === 'Critical' ? 'pin-critical' : n.priority === 'High' ? 'pin-high' : 'pin-medium',
        // Normalize Bihar coords to container: lat 25-27 -> top 10-90%, lng 84-87 -> left 10-90%
        top: (1 - (n.lat - 25) / 2) * 80 + 10,
        left: ((n.lng - 84) / 3) * 80 + 10,
        title: n.title,
        id: n.id,
      })),
      ...volunteers.filter(v => v.lat).map(v => ({
        cls: 'pin-volunteer',
        top: (1 - (v.lat - 25) / 2) * 80 + 10,
        left: ((v.lng - 84) / 3) * 80 + 10,
        title: v.name,
        id: v.id,
      })),
    ];

    return `
      <div class="map-box">
        <div class="map-grid-overlay"></div>
        ${pins.map(p => `
          <div class="map-pin ${p.cls}"
               style="top:${p.top.toFixed(1)}%;left:${p.left.toFixed(1)}%"
               title="${p.title}">
          </div>
        `).join('')}
        <div class="map-center-label">
          <div style="font-size:12px;color:var(--t3)">Bihar, India — ${pins.length} points plotted</div>
          <div style="font-size:11px;color:var(--t4);margin-top:4px">Google Maps JS API renders here in production</div>
        </div>
        <div class="map-legend">
          <div class="map-legend-item"><div class="legend-dot" style="background:var(--red)"></div>Critical</div>
          <div class="map-legend-item"><div class="legend-dot" style="background:var(--orange)"></div>High</div>
          <div class="map-legend-item"><div class="legend-dot" style="background:var(--blue)"></div>Medium</div>
          <div class="map-legend-item"><div class="legend-dot" style="background:var(--green)"></div>Volunteer</div>
        </div>
      </div>`;
  }

  // Public
  return {
    enterPortal,
    goLanding,
    showPage,
    markRead,
    toast,
    renderNeedRow,
    renderVolRow,
    renderMapBox,
    get role() { return currentRole; },
    get page() { return currentPage; },
  };
})();
