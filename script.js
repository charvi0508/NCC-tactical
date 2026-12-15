
// ── Wing Selector Dropdown Handlers ──────────────────────────
function toggleWingDropdown() {
  const menu = document.getElementById('wingDropdownMenu');
  const btn = document.getElementById('wingDropdownBtn');
  if (menu) {
    menu.classList.toggle('open');
    if (btn) btn.classList.toggle('active');
  }
}

function closeWingDropdown() {
  const menu = document.getElementById('wingDropdownMenu');
  const btn = document.getElementById('wingDropdownBtn');
  if (menu) menu.classList.remove('open');
  if (btn) btn.classList.remove('active');
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
  const container = document.querySelector('.wing-dropdown-container');
  const menuBtn = document.getElementById('topbarMenuBtn');
  if (container && !container.contains(e.target) && menuBtn && !menuBtn.contains(e.target)) {
    closeWingDropdown();
  }
});

/* ============================================================
   NCC CADET MANAGEMENT SYSTEM — SCRIPT.JS
   Vanilla JavaScript — LocalStorage — Chart.js
   ============================================================ */

'use strict';

// ── Command & Profile Defaults ─────────────────────────────────
const COMMAND_PROFILE = {
  name: 'Col. Rajeshwar Singh',
  rank: 'Commanding Officer',
  unit: 'NCC HQ Directorate, New Delhi',
  email: 'co.command@ncc.gov.in',
  regNo: 'DIR/NCC/CMD/2021/001',
  joined: 2021
};

const PROFILE_DEFAULTS = {
  army: COMMAND_PROFILE,
  navy: COMMAND_PROFILE,
  air: COMMAND_PROFILE
};


// ── State ──────────────────────────────────────────────────────
let currentWing = localStorage.getItem('ncc_wing') || 'army';
let currentSection = 'dashboard';
let attStatus = 'present';
let sidebarOpen = false;
let currentCampApply = null;
let attChartInstance = null;
let distChartInstance = null;
let campFilter = 'all';

// ── Wing Configuration ─────────────────────────────────────────
const WINGS = {
  army: {
    label: 'ARMY WING',
    icon: 'fa-shield-halved',
    accent: '#6b8c3e',
    accentLight: '#8fb84e',
    accentGlow: 'rgba(107,140,62,0.25)',
    accentDark: '#4a6228',
    banner: 'Army Wing Command Center',
    bannerSub: 'Ground Forces • Infantry Training • Leadership Development',
    totalCadets: 420,
    att: 91,
    camps: 6,
    cssClass: 'wing-army',
    color1: '#6b8c3e',
    color2: '#4a6228',
  },
  navy: {
    label: 'NAVY WING',
    icon: 'fa-anchor',
    accent: '#1a5fa8',
    accentLight: '#2e85e0',
    accentGlow: 'rgba(26,95,168,0.25)',
    accentDark: '#0d3d70',
    banner: 'Navy Wing Operations Center',
    bannerSub: 'Maritime Training • Seamanship • Naval Navigation',
    totalCadets: 310,
    att: 88,
    camps: 5,
    cssClass: 'wing-navy',
    color1: '#1a5fa8',
    color2: '#0d3d70',
  },
  air: {
    label: 'AIR WING',
    icon: 'fa-jet-fighter-up',
    accent: '#0891b2',
    accentLight: '#22d3ee',
    accentGlow: 'rgba(8,145,178,0.25)',
    accentDark: '#065f7d',
    banner: 'Air Wing Flight Control',
    bannerSub: 'Aviation Training • Gliding • Aeromodelling',
    totalCadets: 280,
    att: 94,
    camps: 4,
    cssClass: 'wing-air',
    color1: '#0891b2',
    color2: '#065f7d',
  }
};

// ── Dummy Data ─────────────────────────────────────────────────
const CADETS_DATA = {
  army: [
    { name:'CDT Arjun Sharma',   rank:'Senior Under Officer', points:2450, att:91, badge:'gold'   },
    { name:'CDT Priya Menon',    rank:'Senior Under Officer', points:2840, att:96, badge:'gold'   },
    { name:'CDT Rahul Verma',    rank:'Under Officer',        points:2100, att:88, badge:'silver' },
    { name:'CDT Anika Singh',    rank:'Sergeant',             points:1980, att:85, badge:'silver' },
    { name:'CDT Vikram Rao',     rank:'Corporal',             points:1640, att:79, badge:'bronze' },
    { name:'CDT Neha Gupta',     rank:'Lance Corporal',       points:1420, att:82, badge:'bronze' },
    { name:'CDT Suresh Pillai',  rank:'Cadet',                points:1100, att:74, badge:'bronze' },
    { name:'CDT Kavya Nair',     rank:'Cadet',                points: 980, att:70, badge:'bronze' },
  ],
  navy: [
    { name:'CDT Anjali Iyer',    rank:'Senior Under Officer', points:2710, att:94, badge:'gold'   },
    { name:'CDT Rohan Das',      rank:'Under Officer',        points:2350, att:90, badge:'gold'   },
    { name:'CDT Meera Patel',    rank:'Sergeant',             points:1900, att:87, badge:'silver' },
    { name:'CDT Aryan Shah',     rank:'Corporal',             points:1650, att:83, badge:'silver' },
    { name:'CDT Divya Reddy',    rank:'Lance Corporal',       points:1380, att:77, badge:'bronze' },
    { name:'CDT Sanjay Tiwari',  rank:'Cadet',                points:1050, att:72, badge:'bronze' },
  ],
  air: [
    { name:'CDT Shreya Bose',    rank:'Senior Under Officer', points:2990, att:97, badge:'gold'   },
    { name:'CDT Karan Mehta',    rank:'Under Officer',        points:2560, att:93, badge:'gold'   },
    { name:'CDT Pooja Chopra',   rank:'Sergeant',             points:2100, att:89, badge:'silver' },
    { name:'CDT Nikhil Kumar',   rank:'Corporal',             points:1780, att:85, badge:'silver' },
    { name:'CDT Ritu Saxena',    rank:'Lance Corporal',       points:1430, att:80, badge:'bronze' },
    { name:'CDT Anand Joshi',    rank:'Cadet',                points:1080, att:73, badge:'bronze' },
  ]
};

const CAMPS_DATA = [
  { id:1, title:'Annual Training Camp', location:'Dehradun, Uttarakhand', date:'2025-03-15', endDate:'2025-03-22', type:'training', wing:['army'], elig:'B/C Certificate', icon:'fa-shield-halved', desc:'Intensive week-long infantry training with field exercises.' },
  { id:2, title:'National Integration Camp', location:'New Delhi', date:'2025-04-10', endDate:'2025-04-20', type:'national', wing:['army','navy','air'], elig:'All Cadets', icon:'fa-flag', desc:'Annual NIC bringing all wings together for national integration.' },
  { id:3, title:'Rock Climbing & Trekking', location:'Manali, HP', date:'2025-05-05', endDate:'2025-05-12', type:'adventure', wing:['army'], elig:'A Certificate', icon:'fa-mountain', desc:'Adventure camp with rock climbing, rappelling and trekking.' },
  { id:4, title:'Naval Seamanship Camp', location:'Mumbai, Maharashtra', date:'2025-03-20', endDate:'2025-03-28', type:'training', wing:['navy'], elig:'B/C Certificate', icon:'fa-anchor', desc:'Seamanship, boat pulling and naval navigation training.' },
  { id:5, title:'Nausena Boat Sailing', location:'Kochi, Kerala', date:'2025-05-18', endDate:'2025-05-26', type:'adventure', wing:['navy'], elig:'A Certificate', icon:'fa-sailboat', desc:'Competitive sailing and sea adventure camp.' },
  { id:6, title:'Air Force Familiarization', location:'Agra AFB, UP', date:'2025-04-01', endDate:'2025-04-08', type:'training', wing:['air'], elig:'B/C Certificate', icon:'fa-jet-fighter-up', desc:'Air force base visit with gliding and aeromodelling activities.' },
  { id:7, title:'Aeromodelling Workshop', location:'Bengaluru, Karnataka', date:'2025-06-10', endDate:'2025-06-16', type:'training', wing:['air'], elig:'A Certificate', icon:'fa-plane', desc:'Technical workshop on aircraft models and aviation science.' },
  { id:8, title:'Thal Sainik Camp', location:'Delhi Cantonment', date:'2025-11-01', endDate:'2025-11-15', type:'national', wing:['army','navy','air'], elig:'C Certificate', icon:'fa-star', desc:'Prestigious national-level competitive camp for top cadets.' },
];

const ACHIEVEMENTS_DATA = [
  { icon:'🏅', name:'Best Cadet',     color:'#f59e0b' },
  { icon:'🎖️', name:'NCC B Cert',    color:'#8fb84e' },
  { icon:'🏆', name:'Sports Champ',  color:'#2e85e0' },
  { icon:'⭐', name:'Leadership',    color:'#22d3ee' },
  { icon:'🦅', name:'Eagle Scout',   color:'#b45309' },
  { icon:'💪', name:'Fit Warrior',   color:'#3ecf8e' },
];

const CERTS_DATA = [
  { name:'NCC A Certificate', date:'March 2023', status:'Awarded' },
  { name:'NCC B Certificate', date:'March 2024', status:'Awarded' },
  { name:'NCC C Certificate', date:'March 2025', status:'Pending' },
  { name:'Rock Climbing Certificate', date:'May 2024', status:'Awarded' },
];

const PROFILE_DATA_KEY = 'ncc_profile';
const ATT_DATA_KEY = 'ncc_attendance';
const FITNESS_DATA_KEY = 'ncc_fitness';

// ── Initialization ─────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  initLoadingScreen();
  initParticles();
  initScrollEffects();
  initCounters();
  const attDateInput = document.getElementById('attDate');
  if (attDateInput) attDateInput.valueAsDate = new Date();
});

function initLoadingScreen() {
  setTimeout(() => {
    const ls = document.getElementById('loadingScreen');
    if (ls) {
      ls.classList.add('hidden');
      setTimeout(() => ls.style.display = 'none', 500);
    }
  }, 2200);
}

function initParticles() {
  const container = document.getElementById('heroParticles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `left: ${Math.random() * 100}%; width: ${Math.random() * 4 + 2}px; height: ${Math.random() * 4 + 2}px; animation-duration: ${Math.random() * 10 + 8}s; animation-delay: ${Math.random() * 8}s; opacity: ${Math.random() * 0.5 + 0.2};`;
    container.appendChild(p);
  }
}

function initScrollEffects() {
  window.addEventListener('scroll', () => {
    const nav = document.getElementById('landingNav');
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 50);
  });
}

function initCounters() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        observer.unobserve(e.target);
      }
    });
  });
  document.querySelectorAll('.stat-num[data-target]').forEach(el => observer.observe(el));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target);
  let current = 0;
  const step = target / 50;
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current);
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ── Navigation ─────────────────────────────────────────────────
function toggleMobileNav() {
  document.getElementById('mobileNav').classList.toggle('open');
}

function toggleSidebar() {
  sidebarOpen = !sidebarOpen;
  document.getElementById('sidebar').classList.toggle('open', sidebarOpen);
  document.getElementById('sidebarOverlay').classList.toggle('active', sidebarOpen);
}

function toggleTheme() {
  const html = document.documentElement;
  const current = html.dataset.theme;
  html.dataset.theme = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem('ncc_theme', html.dataset.theme);
}

(function() {
  const t = localStorage.getItem('ncc_theme');
  if (t) document.documentElement.dataset.theme = t;
})();

// ── Wing Selection ─────────────────────────────────────────────
function selectWing(wing) {
  currentWing = wing;
  localStorage.setItem('ncc_wing', wing);
  applyWingTheme(wing);

  const landing = document.getElementById('landingPage');
  const dash = document.getElementById('dashboardPage');
  if (landing) landing.classList.remove('active');
  if (dash) dash.style.display = 'flex';

  initDashboard();
  showSection('dashboard');
}

function applyWingTheme(wing) {
  const w = WINGS[wing];
  const root = document.documentElement;
  root.style.setProperty('--accent',       w.accent);
  root.style.setProperty('--accent-light', w.accentLight);
  root.style.setProperty('--accent-glow',  w.accentGlow);
  root.style.setProperty('--accent-dark',  w.accentDark);

  document.body.classList.remove('wing-army','wing-navy','wing-air');
  document.body.classList.add(w.cssClass);

  const sbIcon = document.getElementById('sidebarIcon');
  if (sbIcon) sbIcon.className = `fas ${w.icon}`;
  
  const sbLabel = document.getElementById('sidebarWingLabel');
  if (sbLabel) sbLabel.textContent = w.label;

  const tbWing = document.getElementById('topbarWing');
  if (tbWing) tbWing.textContent = w.label;

  const dwChip = document.getElementById('dashWingChip');
  if (dwChip) dwChip.textContent = w.label;

  const profile = getProfile();
  const spName = document.getElementById('sidebarProfileName');
  if (spName) spName.textContent = profile.name;
  
  const sRank = document.getElementById('sidebarRank');
  if (sRank) sRank.textContent = profile.rank;

  const pwBadge = document.getElementById('profileWingBadge');
  if (pwBadge) pwBadge.textContent = w.label;
}

function backToLanding() {
  document.getElementById('dashboardPage').style.display = 'none';
  const landing = document.getElementById('landingPage');
  if (landing) landing.classList.add('active');
  window.scrollTo(0,0);
}

// ── Dashboard Initialization ───────────────────────────────────
function initDashboard() {
  const w = WINGS[currentWing];

  const bIcon = document.getElementById('bannerIcon');
  if (bIcon) bIcon.innerHTML = `<i class="fas ${w.icon}"></i>`;
  const bTitle = document.getElementById('bannerTitle');
  if (bTitle) bTitle.textContent = w.banner;
  const bSub = document.getElementById('bannerSubtitle');
  if (bSub) bSub.textContent = w.bannerSub;
  const bCadets = document.getElementById('bStatCadets');
  if (bCadets) bCadets.textContent = w.totalCadets;
  const bAtt = document.getElementById('bStatAtt');
  if (bAtt) bAtt.textContent = w.att + '%';
  const bCamps = document.getElementById('bStatCamps');
  if (bCamps) bCamps.textContent = w.camps;

  const stCadets = document.getElementById('statTotalCadets');
  if (stCadets) stCadets.textContent = w.totalCadets;
  const stAtt = document.getElementById('statAttPct');
  if (stAtt) stAtt.textContent = w.att + '%';
  const stCamps = document.getElementById('statUpcomingCamps');
  if (stCamps) stCamps.textContent = w.camps;

  const cadets = CADETS_DATA[currentWing];
  const best = cadets.reduce((a,b) => a.points > b.points ? a : b);
  const bcName = document.getElementById('bcName');
  if (bcName) bcName.textContent = best.name;
  const bcRank = document.getElementById('bcRank');
  if (bcRank) bcRank.textContent = best.rank;
  const bcPts = document.getElementById('bcPoints');
  if (bcPts) bcPts.textContent = best.points.toLocaleString();

  initAttendanceChart();
  initDistributionChart();

  updateAttCircle(w.att, 'attProgCircle');
  const attDisp = document.getElementById('attPctDisplay');
  if (attDisp) attDisp.textContent = w.att + '%';
  const attPres = document.getElementById('attPresent');
  if (attPres) attPres.textContent = Math.round(w.totalCadets * w.att / 100);
  const attAbs = document.getElementById('attAbsent');
  if (attAbs) attAbs.textContent = Math.round(w.totalCadets * (100 - w.att) / 100);
  const attTD = document.getElementById('attTotalDays');
  if (attTD) attTD.textContent = 30;

  renderLeaderboard();
  renderCamps();
    renderProfile();
    updateFitnessScore(82);
  renderFitnessHistory();
  renderAttendanceTable();
}

// ── Section Navigation ─────────────────────────────────────────
function showSection(section) {
  currentSection = section;

  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.section === section);
  });

  document.querySelectorAll('.content-section').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(`sec-${section}`);
  if (target) target.classList.add('active');

  const labels = {
    dashboard:'Dashboard',
    attendance:'Attendance',
    camps:'Camp Details',
    leaderboard:'Leaderboard',
    fitness:'Fitness Tracker',
    
    profile:'Profile'
  };
  const topSec = document.getElementById('topbarSection');
  if (topSec) topSec.textContent = labels[section] || section;

  if (window.innerWidth < 768 && sidebarOpen) toggleSidebar();
}

// ── Charts ─────────────────────────────────────────────────────
function initAttendanceChart() {
  const ctx = document.getElementById('attendanceChart');
  if (!ctx) return;
  if (attChartInstance) attChartInstance.destroy();

  const wing = WINGS[currentWing];
  const months = ['Sep','Oct','Nov','Dec','Jan','Feb'];
  const base = wing.att;
  const data = months.map((_,i) => Math.max(60, Math.min(100, base + Math.floor(Math.sin(i)*8 + (Math.random()*6-3)))));

  attChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [{
        label: 'Attendance %',
        data,
        backgroundColor: wing.accentGlow,
        borderColor: wing.accentLight,
        borderWidth: 2,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: false, min: 50, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#7a8899', font: { family: 'Rajdhani' } } },
        x: { grid: { display: false }, ticks: { color: '#7a8899', font: { family: 'Rajdhani' } } }
      }
    }
  });
}

function initDistributionChart() {
  const ctx = document.getElementById('distributionChart');
  if (!ctx) return;
  if (distChartInstance) distChartInstance.destroy();

  const wing = WINGS[currentWing];
  distChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Senior', 'Intermediate', 'Junior'],
      datasets: [{
        data: [30, 45, 25],
        backgroundColor: [wing.accent, wing.accentLight, wing.accentDark],
        borderWidth: 0,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#7a8899', font: { family: 'Rajdhani', weight: '600' }, padding: 12, boxWidth: 12 }
        }
      }
    }
  });
}


function updateFitnessScore(score) {
  const circumference = 2 * Math.PI * 50;
  const fill = document.getElementById('scoreFill');
  if (fill) fill.style.strokeDasharray = `${circumference * score / 100}, ${circumference}`;
  const el = document.getElementById('scoreText');
  if (el) el.textContent = score;
}

// ── Attendance ─────────────────────────────────────────────────
function getAttendanceData() {
  return JSON.parse(localStorage.getItem(ATT_DATA_KEY + '_' + currentWing) || '[]');
}

function saveAttendanceData(data) {
  localStorage.setItem(ATT_DATA_KEY + '_' + currentWing, JSON.stringify(data));
}

function renderAttendanceTable(filter = {}) {
  let data = getAttendanceData();
  if (data.length === 0) {
    const cadets = CADETS_DATA[currentWing];
    const today = new Date();
    cadets.forEach((c, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      data.push({
        id: Date.now() + i,
        name: c.name,
        rank: c.rank,
        date: d.toISOString().split('T')[0],
        status: Math.random() > 0.15 ? 'present' : 'absent'
      });
    });
    saveAttendanceData(data);
  }

  if (filter.date)   data = data.filter(r => r.date === filter.date);
  if (filter.status) data = data.filter(r => r.status === filter.status);
  if (filter.search) data = data.filter(r => r.name.toLowerCase().includes(filter.search.toLowerCase()));

  const tbody = document.getElementById('attendanceTbody');
  if (!tbody) return;

  tbody.innerHTML = data.length === 0
    ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:32px">No records found</td></tr>'
    : data.map((r, i) => `<tr>
        <td>${i + 1}</td>
        <td><strong>${r.name}</strong></td>
        <td style="color:var(--text-muted);font-size:13px">${r.rank}</td>
        <td>${formatDate(r.date)}</td>
        <td>
          <span class="status-badge ${r.status === 'present' ? 'status-present' : 'status-absent'}">
            <i class="fas fa-circle" style="font-size:6px"></i> ${r.status.charAt(0).toUpperCase() + r.status.slice(1)}
          </span>
        </td>
        <td>
          <button onclick="toggleAttStatus(${r.id})" class="btn-outline-sm">
            <i class="fas fa-arrows-rotate"></i> Toggle
          </button>
          <button onclick="deleteAttRecord(${r.id})" style="color:var(--danger);margin-left:6px;font-size:13px;padding:4px 8px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:6px">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`).join('');

  const all = getAttendanceData();
  const present = all.filter(r => r.status === 'present').length;
  const absent  = all.filter(r => r.status === 'absent').length;
  const pct = all.length ? Math.round(present / all.length * 100) : 0;

  updateAttCircle(pct, 'attProgCircle');
  const pdEl = document.getElementById('attPctDisplay');
  if (pdEl) pdEl.textContent = pct + '%';
  const prEl = document.getElementById('attPresent');
  if (prEl) prEl.textContent = present;
  const abEl = document.getElementById('attAbsent');
  if (abEl) abEl.textContent = absent;
  const tdEl = document.getElementById('attTotalDays');
  if (tdEl) tdEl.textContent = all.length;
}

function updateAttCircle(pct, circleId) {
  const circle = document.getElementById(circleId);
  if (!circle) return;
  const circumference = 2 * Math.PI * 40;
  circle.style.strokeDasharray = `${circumference * pct / 100}, ${circumference}`;
}

function filterAttendance() {
  const filter = {
    date:   document.getElementById('attDateFilter').value,
    status: document.getElementById('attStatusFilter').value,
    search: document.getElementById('attSearch').value,
  };
  renderAttendanceTable(filter);
}

function toggleAttStatus(id) {
  const data = getAttendanceData();
  const rec = data.find(r => r.id === id);
  if (rec) {
    rec.status = rec.status === 'present' ? 'absent' : 'present';
    saveAttendanceData(data);
    renderAttendanceTable();
    showToast(`Status updated to ${rec.status}`, 'success');
  }
}

function deleteAttRecord(id) {
  let data = getAttendanceData();
  data = data.filter(r => r.id !== id);
  saveAttendanceData(data);
  renderAttendanceTable();
  showToast('Record deleted', 'warning');
}

function openAddAttendanceModal() {
  document.getElementById('attCadetName').value = '';
  document.getElementById('attDate').valueAsDate = new Date();
  setAttStatus('present');
  openModal('addAttModal');
}

function setAttStatus(status) {
  attStatus = status;
  document.getElementById('togglePresent').classList.toggle('active', status === 'present');
  document.getElementById('toggleAbsent').classList.toggle('active', status === 'absent');
}

function saveAttendance() {
  const name = document.getElementById('attCadetName').value.trim();
  const rank = document.getElementById('attCadetRank').value;
  const date = document.getElementById('attDate').value;
  if (!name || !date) {
    showToast('Please fill all fields', 'error');
    return;
  }

  const data = getAttendanceData();
  data.unshift({ id: Date.now(), name, rank, date, status: attStatus });
  saveAttendanceData(data);
  renderAttendanceTable();
  closeModal('addAttModal');
  showToast(`Attendance marked: ${name} — ${attStatus}`, 'success');
}

// ── Leaderboard ────────────────────────────────────────────────
function renderLeaderboard(filter = {}) {
  let cadets = CADETS_DATA[currentWing].slice().sort((a,b) => b.points - a.points);

  if (filter.search) cadets = cadets.filter(c => c.name.toLowerCase().includes(filter.search.toLowerCase()));
  if (filter.badge && filter.badge !== 'all') cadets = cadets.filter(c => c.badge === filter.badge);

  const podium = document.getElementById('podium');
  if (podium && cadets.length >= 3) {
    podium.innerHTML = `${podiumItem(cadets[1], 2, '#94a3b8', '2')} ${podiumItem(cadets[0], 1, 'var(--warning)', '1')} ${podiumItem(cadets[2], 3, '#b45309', '3')}`;
  }

  const tbody = document.getElementById('leaderboardTbody');
  if (!tbody) return;
  tbody.innerHTML = cadets.map((c, i) => `<tr>
    <td class="lb-rank-num ${i<3 ? `lb-rank-${i+1}` : ''}">
      ${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i+1)}
    </td>
    <td>
      <div style="display:flex;align-items:center;gap:10px">
        <div style="width:36px;height:36px;border-radius:50%;background:var(--accent-glow);border:2px solid var(--accent);display:flex;align-items:center;justify-content:center;font-size:16px;color:var(--accent-light)"><i class="fas fa-user-shield"></i></div>
        <div>
          <div style="font-family:var(--font-ui);font-weight:700">${c.name}</div>
          <div style="font-size:12px;color:var(--text-muted)">${c.rank}</div>
        </div>
      </div>
    </td>
    <td><span class="wing-chip" style="font-size:10px">${WINGS[currentWing].label}</span></td>
    <td><strong style="font-family:var(--font-display);color:var(--accent-light)">${c.points.toLocaleString()}</strong></td>
    <td>${badgePill(c.badge)}</td>
    <td>
      <div style="display:flex;align-items:center;gap:8px">
        <div style="flex:1;height:6px;background:var(--bg3);border-radius:3px;overflow:hidden">
          <div style="width:${c.att}%;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent-light));border-radius:3px"></div>
        </div>
        <span style="font-family:var(--font-ui);font-size:12px;font-weight:700;color:var(--accent-light)">${c.att}%</span>
      </div>
    </td>
  </tr>`).join('');
}

function podiumItem(c, pos, color, label) {
  return `<div class="podium-item podium-${pos}">
    <div class="podium-avatar"><i class="fas fa-user-shield"></i></div>
    <div class="podium-name">${c.name.split(' ').slice(0,2).join(' ')}</div>
    <div class="podium-pts">${c.points.toLocaleString()} pts</div>
    <div class="podium-block">${label}</div>
  </div>`;
}

function badgePill(badge) {
  const map = {
    gold:   { label:'Gold', cls:'gold', icon:'fa-medal' },
    silver: { label:'Silver', cls:'silver', icon:'fa-shield-halved' },
    bronze: { label:'Bronze', cls:'bronze', icon:'fa-trophy' },
  };
  const b = map[badge] || map.bronze;
  return `<span class="badge-pill ${b.cls}"><i class="fas ${b.icon}"></i> ${b.label}</span>`;
}

function filterLeaderboard() {
  renderLeaderboard({
    search: document.getElementById('lbSearch').value,
    badge:  document.getElementById('lbFilter').value,
  });
}

// ── Camps ──────────────────────────────────────────────────────
function renderCamps() {
  let camps = CAMPS_DATA.filter(c => c.wing.includes(currentWing));
  if (campFilter !== 'all') camps = camps.filter(c => c.type === campFilter);

  const grid = document.getElementById('campsGrid');
  if (!grid) return;

  grid.innerHTML = camps.length === 0
    ? '<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:48px;font-family:var(--font-ui)">No camps found for current filter.</div>'
    : camps.map(c => {
        const countdown = countdownText(c.date);
        return `<div class="camp-card glass-card" data-type="${c.type}">
          <div class="camp-card-header">
            <div class="camp-card-badge"><i class="fas ${c.icon}"></i> ${c.type.toUpperCase()}</div>
            <div class="camp-card-title">${c.title}</div>
            <div class="camp-card-loc"><i class="fas fa-location-dot"></i> ${c.location}</div>
          </div>
          <div class="camp-card-body">
            <div class="camp-meta">
              <div class="camp-meta-row"><i class="fas fa-calendar-days"></i> ${formatDate(c.date)} – ${formatDate(c.endDate)}</div>
              <div class="camp-meta-row"><i class="fas fa-info-circle"></i> ${c.desc}</div>
            </div>
            <div class="camp-countdown">
              <span class="countdown-label">Starts in</span>
              <span class="countdown-time">${countdown}</span>
            </div>
            <div class="camp-footer">
              <span class="camp-elig"><i class="fas fa-user-check"></i> ${c.elig}</span>
              <button class="btn-primary-sm" onclick="openCampApply(${c.id}, '${c.title}')">
                <i class="fas fa-paper-plane"></i> Apply
              </button>
            </div>
          </div>
        </div>`;
      }).join('');
}

function filterCamps(type, btn) {
  campFilter = type;
  document.querySelectorAll('#sec-camps .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderCamps();
}

function countdownText(dateStr) {
  const diff = new Date(dateStr) - new Date();
  if (diff < 0) return 'Camp Ended';
  const days = Math.floor(diff / 86400000);
  if (days > 30) return `${Math.floor(days/30)} months`;
  if (days > 0) return `${days} days`;
  return 'Today!';
}

function openCampApply(id, title) {
  currentCampApply = id;
  document.getElementById('campApplyName').textContent = title;
  document.getElementById('applyName').value = getProfile().name;
  document.getElementById('applyRegNo').value = getProfile().regNo;
  document.getElementById('applyReason').value = '';
  openModal('campApplyModal');
}

function submitCampApply() {
  const name = document.getElementById('applyName').value.trim();
  const reg  = document.getElementById('applyRegNo').value.trim();
  if (!name || !reg) {
    showToast('Please fill all fields', 'error');
    return;
  }
  closeModal('campApplyModal');
  showToast('Application submitted successfully! You will be notified.', 'success');
}

// ── Fitness ────────────────────────────────────────────────────
function calculateBMI() {
  const h = parseFloat(document.getElementById('bmiHeight').value) / 100;
  const w = parseFloat(document.getElementById('bmiWeight').value);
  if (!h || !w || h <= 0 || w <= 0) {
    showToast('Enter valid height and weight', 'error');
    return;
  }

  const bmi = (w / (h * h)).toFixed(1);
  let cat, pos;

  if (bmi < 18.5)      { cat = 'Underweight'; pos = 5; }
  else if (bmi < 25)   { cat = 'Normal Weight'; pos = 35; }
  else if (bmi < 30)   { cat = 'Overweight'; pos = 65; }
  else                 { cat = 'Obese'; pos = 90; }

  document.getElementById('bmiValue').textContent = bmi;
  document.getElementById('bmiCategory').textContent = cat;
  document.getElementById('bmiBarFill').style.left = pos + '%';
  document.getElementById('bmiResult').style.display = 'block';

  const fd = getFitnessData();
  fd.bmi = bmi;
  fd.bmiCat = cat;
  saveFitnessData(fd);
  showToast(`BMI calculated: ${bmi} (${cat})`, 'success');
}

function logRun() {
  const dist = parseFloat(document.getElementById('runDist').value);
  const time = parseFloat(document.getElementById('runTime').value);
  if (!dist || !time) {
    showToast('Enter distance and time', 'error');
    return;
  }

  const pace = (time / dist).toFixed(1);
  const fd = getFitnessData();
  fd.runs = fd.runs || [];
  fd.runs.unshift({ dist, time, pace, date: new Date().toLocaleDateString() });
  if (fd.runs.length > 5) fd.runs.pop();
  saveFitnessData(fd);
  renderFitnessHistory();
  document.getElementById('runDist').value = '';
  document.getElementById('runTime').value = '';
  showToast(`Run logged: ${dist}km in ${time} mins (Pace: ${pace} min/km)`, 'success');
}

function logPushup() {
  const sets = parseInt(document.getElementById('pushupSets').value);
  const reps = parseInt(document.getElementById('pushupReps').value);
  if (!sets || !reps) {
    showToast('Enter sets and reps', 'error');
    return;
  }

  const total = sets * reps;
  const fd = getFitnessData();
  fd.pushups = fd.pushups || [];
  fd.pushups.unshift({ sets, reps, total, date: new Date().toLocaleDateString() });
  if (fd.pushups.length > 5) fd.pushups.pop();
  saveFitnessData(fd);
  renderFitnessHistory();
  document.getElementById('pushupSets').value = '';
  document.getElementById('pushupReps').value = '';
  showToast(`Pushups logged: ${sets} sets × ${reps} reps = ${total} total`, 'success');
}

function getFitnessData() {
  return JSON.parse(localStorage.getItem(FITNESS_DATA_KEY + '_' + currentWing) || '{"runs":[],"pushups":[]}');
}

function saveFitnessData(data) {
  localStorage.setItem(FITNESS_DATA_KEY + '_' + currentWing, JSON.stringify(data));
}

function renderFitnessHistory() {
  const fd = getFitnessData();
  const rh = document.getElementById('runHistory');
  const ph = document.getElementById('pushupHistory');

  if (rh) {
    rh.innerHTML = fd.runs.length === 0
      ? '<div style="color:var(--text-muted);font-size:13px;font-family:var(--font-ui)">No runs logged yet</div>'
      : fd.runs.map(r => `<div class="hist-item">
          <div><strong>${r.dist}km</strong> in ${r.time} min</div>
          <span>Pace: ${r.pace} min/km | ${r.date}</span>
        </div>`).join('');
  }

  if (ph) {
    ph.innerHTML = fd.pushups.length === 0
      ? '<div style="color:var(--text-muted);font-size:13px;font-family:var(--font-ui)">No sessions logged yet</div>'
      : fd.pushups.map(p => `<div class="hist-item">
          <div><strong>${p.total}</strong> pushups</div>
          <span>${p.sets}×${p.reps} | ${p.date}</span>
        </div>`).join('');
  }
}

// ── Profile ────────────────────────────────────────────────────

function getProfile() {
  const saved = JSON.parse(localStorage.getItem(PROFILE_DATA_KEY + '_' + currentWing) || 'null');
  return saved || PROFILE_DEFAULTS[currentWing] || COMMAND_PROFILE;
}

function saveProfileData(data) {
  localStorage.setItem(PROFILE_DATA_KEY + '_' + currentWing, JSON.stringify(data));
}

function renderProfile() {
  const p = getProfile();
  const w = WINGS[currentWing];

  const pName = document.getElementById('profileName');
  if (pName) pName.textContent = p.name;
  const prBadge = document.getElementById('profileRankBadge');
  if (prBadge) prBadge.textContent = p.rank;
  const pwBadge = document.getElementById('profileWingBadge');
  if (pwBadge) pwBadge.textContent = w.label;

  const pcReg = document.getElementById('pcRegNo');
  if (pcReg) pcReg.textContent = p.regNo;
  const pcJ = document.getElementById('pcJoined');
  if (pcJ) pcJ.textContent = `Joined: ${p.joined}`;
  const pcU = document.getElementById('pcUnit');
  if (pcU) pcU.textContent = p.unit;
  const pcE = document.getElementById('pcEmail');
  if (pcE) pcE.textContent = p.email;
  const pcA = document.getElementById('pcAtt');
  if (pcA) pcA.textContent = w.att + '%';
  const pcF = document.getElementById('pcFit');
  if (pcF) pcF.textContent = '82';

  const cadets = CADETS_DATA[currentWing];
  const cadet  = cadets.find(c => c.name === p.name) || cadets[0];
  const pcP = document.getElementById('pcPts');
  if (pcP) pcP.textContent = cadet ? cadet.points.toLocaleString() : '—';

  const grid = document.getElementById('achievementsGrid');
  if (grid) {
    grid.innerHTML = ACHIEVEMENTS_DATA.map(a => `<div class="achievement-item">
      <span class="achievement-icon">${a.icon}</span>
      <div class="achievement-name" style="color:var(--text-muted)">${a.name}</div>
    </div>`).join('');
  }

  const certsList = document.getElementById('certsList');
  if (certsList) {
    certsList.innerHTML = CERTS_DATA.map(c => `<div class="cert-item">
      <div class="cert-icon"><i class="fas fa-certificate"></i></div>
      <div class="cert-info">
        <div class="cert-name">${c.name}</div>
        <div class="cert-date">${c.date}</div>
      </div>
      <span class="cert-status" style="${c.status==='Pending'?'background:rgba(245,158,11,0.1);color:var(--warning);border-color:rgba(245,158,11,0.3)':''}">${c.status}</span>
    </div>`).join('');
  }

  const spName = document.getElementById('sidebarProfileName');
  if (spName) spName.textContent = p.name;
  const sbRank = document.getElementById('sidebarRank');
  if (sbRank) sbRank.textContent = p.rank;
}

function openEditProfile() {
  const p = getProfile();
  document.getElementById('editName').value  = p.name;
  document.getElementById('editRank').value  = p.rank;
  document.getElementById('editUnit').value  = p.unit;
  document.getElementById('editEmail').value = p.email;
  document.getElementById('editYear').value  = p.joined;
  openModal('editProfileModal');
}

function saveProfile() {
  const name   = document.getElementById('editName').value.trim();
  const rank   = document.getElementById('editRank').value;
  const unit   = document.getElementById('editUnit').value.trim();
  const email  = document.getElementById('editEmail').value.trim();
  const joined = parseInt(document.getElementById('editYear').value);

  if (!name) {
    showToast('Name is required', 'error');
    return;
  }

  const p = getProfile();
  const updated = { ...p, name, rank, unit, email, joined };
  saveProfileData(updated);
  renderProfile();
  closeModal('editProfileModal');
  showToast('Profile updated successfully!', 'success');
}

// ── Global Search ──────────────────────────────────────────────
function globalSearchHandler() {
  const q = document.getElementById('globalSearch').value.toLowerCase();
  if (!q) return;

  const found = CADETS_DATA[currentWing].find(c => c.name.toLowerCase().includes(q));
  if (found) {
    showSection('leaderboard');
    document.getElementById('lbSearch').value = q;
    filterLeaderboard();
  }
}

// ── Modal Helpers ──────────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('open');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}

// ── Toast Notifications ────────────────────────────────────────
function showToast(msg, type = 'success') {
  const icons = { success:'fa-circle-check', error:'fa-circle-xmark', warning:'fa-triangle-exclamation', info:'fa-circle-info' };
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.success}"></i><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// ── Utility ────────────────────────────────────────────────────
function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

// ── Live Countdown Tick ────────────────────────────────────────
function tickCountdowns() {
  if (currentSection === 'camps') renderCamps();
}
setInterval(tickCountdowns, 60000);

// ── Keyboard Shortcuts ─────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    if (sidebarOpen) toggleSidebar();
  }
});

// ── Window resize ──────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (window.innerWidth >= 768 && sidebarOpen) {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
    sidebarOpen = false;
  }
});

// ── Initial Toast ──────────────────────────────────────────────
setTimeout(() => {
  const dashPage = document.getElementById('dashboardPage');
  if (dashPage && dashPage.style.display === 'flex') {
    showToast(`Welcome to ${WINGS[currentWing].label} Dashboard!`, 'success');
  }
}, 2500);