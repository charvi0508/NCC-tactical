/* NCC MySQL bridge
   Keep this file AFTER script.js in index.html.
   It replaces browser-local persistence for attendance, camps,
   fitness and profile data with calls to the Express API.
*/
"use strict";

const NCC_API = "/api";
let nccProfileCache = null;
let nccFitnessCache = [];

async function nccRequest(path, options = {}) {
  const response = await fetch(`${NCC_API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "The server request failed.");
  return payload;
}

function nccHandleError(error) {
  console.error(error);
  if (typeof showToast === "function") showToast(error.message || "Database request failed.", "error");
}

async function nccLoadWingData() {
  try {
    const wing = currentWing;
    const [cadets, attendance, camps, profile, fitness] = await Promise.all([
      nccRequest(`/cadets/${wing}`),
      nccRequest(`/attendance/${wing}`),
      nccRequest(`/camps/${wing}`),
      nccRequest(`/profile/${wing}`),
      nccRequest(`/fitness/${wing}`)
    ]);

    CADETS_DATA[wing] = cadets.map(c => ({
      name: c.name, rank: c.rank, points: Number(c.points),
      att: Number(c.att), badge: c.badge, id: c.id
    }));
    CAMPS_DATA.splice(0, CAMPS_DATA.length,
      ...CAMPS_DATA.filter(c => !c.wing.includes(wing)), ...camps);
    nccProfileCache = profile;
    nccFitnessCache = fitness;

    const total = CADETS_DATA[wing].length;
    if (total) WINGS[wing].totalCadets = total;
    if (attendance.length) {
      const present = attendance.filter(a => a.status === "present").length;
      WINGS[wing].att = Math.round(present / attendance.length * 100);
    }

    // Refresh the UI with server data after the initial layout is ready.
    renderLeaderboard();
    renderCamps();
    renderProfile();
    renderAttendanceTable();
    renderFitnessHistory();

    const best = CADETS_DATA[wing].slice().sort((a,b) => b.points-a.points)[0];
    if (best) {
      const name = document.getElementById("bcName");
      const rank = document.getElementById("bcRank");
      const points = document.getElementById("bcPoints");
      if (name) name.textContent = best.name;
      if (rank) rank.textContent = best.rank;
      if (points) points.textContent = best.points.toLocaleString();
    }

    const totalEl = document.getElementById("statTotalCadets");
    const attEl = document.getElementById("statAttPct");
    const bannerCadets = document.getElementById("bStatCadets");
    const bannerAtt = document.getElementById("bStatAtt");
    if (totalEl) totalEl.textContent = total;
    if (bannerCadets) bannerCadets.textContent = total;
    if (attEl) attEl.textContent = WINGS[wing].att + "%";
    if (bannerAtt) bannerAtt.textContent = WINGS[wing].att + "%";
  } catch (error) {
    nccHandleError(error);
  }
}

// Keep original dashboard setup (charts, wing colours, layout), then hydrate from MySQL.
const nccOriginalInitDashboard = initDashboard;
initDashboard = function() {
  nccOriginalInitDashboard();
  nccLoadWingData();
};

getAttendanceData = function() {
  return window.__nccAttendanceCache || [];
};

renderAttendanceTable = async function(filter = {}) {
  try {
    const data = await nccRequest(`/attendance/${currentWing}`);
    window.__nccAttendanceCache = data;
    let shown = data.slice();
    if (filter.date) shown = shown.filter(r => r.date === filter.date);
    if (filter.status) shown = shown.filter(r => r.status === filter.status);
    if (filter.search) shown = shown.filter(r => r.name.toLowerCase().includes(filter.search.toLowerCase()));

    const tbody = document.getElementById("attendanceTbody");
    if (tbody) {
      tbody.innerHTML = shown.length ? shown.map((r,i) => `
        <tr>
          <td>${i+1}</td><td><strong>${nccEscape(r.name)}</strong></td>
          <td style="color:var(--text-muted);font-size:13px">${nccEscape(r.rank)}</td>
          <td>${formatDate(r.date)}</td>
          <td><span class="status-badge ${r.status === "present" ? "status-present" : "status-absent"}">
            <i class="fas fa-circle" style="font-size:6px"></i> ${r.status[0].toUpperCase()+r.status.slice(1)}
          </span></td>
          <td>
            <button onclick="toggleAttStatus(${Number(r.id)})" class="btn-outline-sm"><i class="fas fa-arrows-rotate"></i> Toggle</button>
            <button onclick="deleteAttRecord(${Number(r.id)})" style="color:var(--danger);margin-left:6px;font-size:13px;padding:4px 8px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:6px"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`).join("") :
        '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:32px">No records found</td></tr>';
    }

    const present = data.filter(r => r.status === "present").length;
    const absent = data.filter(r => r.status === "absent").length;
    const pct = data.length ? Math.round(present / data.length * 100) : 0;
    updateAttCircle(pct, "attProgCircle");
    const values = {attPctDisplay:pct+"%",attPresent:present,attAbsent:absent,attTotalDays:data.length};
    Object.entries(values).forEach(([id,value]) => {
      const el = document.getElementById(id); if (el) el.textContent = value;
    });
  } catch (error) { nccHandleError(error); }
};

function nccEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);
}

toggleAttStatus = async function(id) {
  try {
    const rows = await nccRequest(`/attendance/${currentWing}`);
    const record = rows.find(r => Number(r.id) === Number(id));
    if (!record) return;
    const status = record.status === "present" ? "absent" : "present";
    await nccRequest(`/attendance/${currentWing}/${id}`, {
      method:"PATCH", body:JSON.stringify({status})
    });
    await renderAttendanceTable();
    showToast(`Status updated to ${status}`, "success");
  } catch (error) { nccHandleError(error); }
};

deleteAttRecord = async function(id) {
  try {
    await nccRequest(`/attendance/${currentWing}/${id}`, {method:"DELETE"});
    await renderAttendanceTable();
    showToast("Record deleted", "warning");
  } catch (error) { nccHandleError(error); }
};

saveAttendance = async function() {
  const name = document.getElementById("attCadetName").value.trim();
  const rank = document.getElementById("attCadetRank").value;
  const date = document.getElementById("attDate").value;
  if (!name || !date) return showToast("Please fill all fields", "error");
  try {
    await nccRequest(`/attendance/${currentWing}`, {
      method:"POST", body:JSON.stringify({name,rank,date,status:attStatus})
    });
    await renderAttendanceTable();
    closeModal("addAttModal");
    showToast(`Attendance marked: ${name} — ${attStatus}`, "success");
  } catch (error) { nccHandleError(error); }
};

renderCamps = function() {
  let camps = CAMPS_DATA.filter(c => Array.isArray(c.wing) && c.wing.includes(currentWing));
  if (campFilter !== "all") camps = camps.filter(c => c.type === campFilter);
  const grid = document.getElementById("campsGrid");
  if (!grid) return;
  grid.innerHTML = camps.length ? camps.map(c => `
    <div class="camp-card glass-card" data-type="${nccEscape(c.type)}">
      <div class="camp-card-header">
        <div class="camp-card-badge"><i class="fas ${nccEscape(c.icon)}"></i> ${nccEscape(c.type.toUpperCase())}</div>
        <div class="camp-card-title">${nccEscape(c.title)}</div>
        <div class="camp-card-loc"><i class="fas fa-location-dot"></i> ${nccEscape(c.location)}</div>
      </div>
      <div class="camp-card-body">
        <div class="camp-meta">
          <div class="camp-meta-row"><i class="fas fa-calendar-days"></i> ${formatDate(c.date)} – ${formatDate(c.endDate)}</div>
          <div class="camp-meta-row"><i class="fas fa-info-circle"></i> ${nccEscape(c.desc || "")}</div>
        </div>
        <div class="camp-countdown"><span class="countdown-label">Starts in</span><span class="countdown-time">${countdownText(c.date)}</span></div>
        <div class="camp-footer">
          <span class="camp-elig"><i class="fas fa-user-check"></i> ${nccEscape(c.elig)}</span>
          <button class="btn-primary-sm" onclick="openCampApply(${Number(c.id)}, '${String(c.title).replace(/'/g,"\\'")}')"><i class="fas fa-paper-plane"></i> Apply</button>
        </div>
      </div>
    </div>`).join("") :
    '<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:48px;font-family:var(--font-ui)">No camps found for current filter.</div>';
};

submitCampApply = async function() {
  const name = document.getElementById("applyName").value.trim();
  const regNo = document.getElementById("applyRegNo").value.trim();
  const reason = document.getElementById("applyReason").value.trim();
  if (!name || !regNo) return showToast("Please fill all fields", "error");
  try {
    await nccRequest("/camp-applications", {
      method:"POST",
      body:JSON.stringify({campId:currentCampApply,wing:currentWing,name,regNo,reason})
    });
    closeModal("campApplyModal");
    showToast("Application submitted successfully!", "success");
  } catch (error) { nccHandleError(error); }
};

getProfile = function() {
  return nccProfileCache || PROFILE_DEFAULTS[currentWing] || COMMAND_PROFILE;
};

renderProfile = function() {
  const p = getProfile();
  const w = WINGS[currentWing];
  const fields = {
    profileName:p.name, profileRankBadge:p.rank, profileWingBadge:w.label,
    pcRegNo:p.regNo, pcUnit:p.unit, pcEmail:p.email,
    pcAtt:w.att+"%", pcFit:"82"
  };
  Object.entries(fields).forEach(([id,value]) => {
    const el = document.getElementById(id); if (el) el.textContent = value;
  });
  const sidebarName = document.getElementById("sidebarProfileName");
  const sidebarRank = document.getElementById("sidebarRank");
  if (sidebarName) sidebarName.textContent = p.name;
  if (sidebarRank) sidebarRank.textContent = p.rank;
};

saveProfile = async function() {
  const updated = {
    name:document.getElementById("editName").value.trim(),
    rank:document.getElementById("editRank").value,
    unit:document.getElementById("editUnit").value.trim(),
    email:document.getElementById("editEmail").value.trim(),
    joined:Number.parseInt(document.getElementById("editYear").value,10),
    regNo:getProfile().regNo
  };
  if (!updated.name || !updated.unit || !updated.email || !Number.isInteger(updated.joined))
    return showToast("Please complete all profile fields", "error");
  try {
    nccProfileCache = await nccRequest(`/profile/${currentWing}`, {
      method:"PUT", body:JSON.stringify(updated)
    });
    renderProfile();
    closeModal("editProfileModal");
    showToast("Profile updated successfully!", "success");
  } catch (error) { nccHandleError(error); }
};

openEditProfile = function() {
  const p = getProfile();
  document.getElementById("editName").value = p.name;
  document.getElementById("editRank").value = p.rank;
  document.getElementById("editUnit").value = p.unit;
  document.getElementById("editEmail").value = p.email;
  document.getElementById("editYear").value = p.joined;
  openModal("editProfileModal");
};

getFitnessData = function() {
  return {
    runs:nccFitnessCache.filter(x => x.type === "run"),
    pushups:nccFitnessCache.filter(x => x.type === "pushup"),
    bmi:nccFitnessCache.find(x => x.type === "bmi")?.bmi,
    bmiCat:nccFitnessCache.find(x => x.type === "bmi")?.bmiCat
  };
};

renderFitnessHistory = function() {
  const runs = nccFitnessCache.filter(x => x.type === "run").slice(0,5);
  const pushups = nccFitnessCache.filter(x => x.type === "pushup").slice(0,5);
  const rh = document.getElementById("runHistory");
  const ph = document.getElementById("pushupHistory");
  if (rh) rh.innerHTML = runs.length ? runs.map(r => `
    <div class="hist-item"><div><strong>${r.dist}km</strong> in ${r.time} min</div>
    <span>Pace: ${r.pace} min/km | ${nccEscape(r.date)}</span></div>`).join("") :
    '<div style="color:var(--text-muted);font-size:13px;font-family:var(--font-ui)">No runs logged yet</div>';
  if (ph) ph.innerHTML = pushups.length ? pushups.map(p => `
    <div class="hist-item"><div><strong>${p.total}</strong> pushups</div>
    <span>${p.sets}×${p.reps} | ${nccEscape(p.date)}</span></div>`).join("") :
    '<div style="color:var(--text-muted);font-size:13px;font-family:var(--font-ui)">No sessions logged yet</div>';
};

logRun = async function() {
  const dist = Number.parseFloat(document.getElementById("runDist").value);
  const time = Number.parseFloat(document.getElementById("runTime").value);
  if (!(dist > 0) || !(time > 0)) return showToast("Enter valid distance and time", "error");
  const pace = Number((time/dist).toFixed(1));
  try {
    await nccRequest(`/fitness/${currentWing}`, {
      method:"POST",body:JSON.stringify({type:"run",dist,time,pace})
    });
    nccFitnessCache = await nccRequest(`/fitness/${currentWing}`);
    renderFitnessHistory();
    document.getElementById("runDist").value = "";
    document.getElementById("runTime").value = "";
    showToast(`Run logged: ${dist}km in ${time} mins (Pace: ${pace} min/km)`, "success");
  } catch (error) { nccHandleError(error); }
};

logPushup = async function() {
  const sets = Number.parseInt(document.getElementById("pushupSets").value,10);
  const reps = Number.parseInt(document.getElementById("pushupReps").value,10);
  if (!(sets > 0) || !(reps > 0)) return showToast("Enter valid sets and reps", "error");
  const total = sets*reps;
  try {
    await nccRequest(`/fitness/${currentWing}`, {
      method:"POST",body:JSON.stringify({type:"pushup",sets,reps,total})
    });
    nccFitnessCache = await nccRequest(`/fitness/${currentWing}`);
    renderFitnessHistory();
    document.getElementById("pushupSets").value = "";
    document.getElementById("pushupReps").value = "";
    showToast(`Pushups logged: ${sets} sets × ${reps} reps = ${total} total`, "success");
  } catch (error) { nccHandleError(error); }
};

calculateBMI = async function() {
  const height = Number.parseFloat(document.getElementById("bmiHeight").value);
  const weight = Number.parseFloat(document.getElementById("bmiWeight").value);
  if (!(height > 0) || !(weight > 0)) return showToast("Enter valid height and weight", "error");
  const bmi = Number((weight/((height/100)**2)).toFixed(1));
  let bmiCat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal Weight" : bmi < 30 ? "Overweight" : "Obese";
  try {
    await nccRequest(`/fitness/${currentWing}`, {
      method:"POST",body:JSON.stringify({type:"bmi",height,weight,bmi,bmiCat})
    });
    nccFitnessCache = await nccRequest(`/fitness/${currentWing}`);
    document.getElementById("bmiValue").textContent = bmi;
    document.getElementById("bmiCategory").textContent = bmiCat;
    document.getElementById("bmiBarFill").style.left =
      (bmi < 18.5 ? 5 : bmi < 25 ? 35 : bmi < 30 ? 65 : 90) + "%";
    document.getElementById("bmiResult").style.display = "block";
    showToast("BMI result saved to database.", "success");
  } catch (error) { nccHandleError(error); }
};

// Use API-driven search data once the wing's cadets have loaded.
globalSearchHandler = function() {
  const q = document.getElementById("globalSearch").value.toLowerCase().trim();
  if (!q) return;
  const found = CADETS_DATA[currentWing].some(c => c.name.toLowerCase().includes(q));
  if (found) {
    showSection("leaderboard");
    document.getElementById("lbSearch").value = q;
    filterLeaderboard();
  }
};

window.addEventListener("DOMContentLoaded", () => {
  nccRequest("/health").then(() => {
    if (document.getElementById("dashboardPage")?.style.display === "flex") nccLoadWingData();
  }).catch(nccHandleError);
});
// ========================================
// CADET MANAGEMENT - LOAD AND DISPLAY
// ========================================

let managedCadetsCache = [];

async function renderManagedCadets() {
  const tbody = document.getElementById("managedCadetsTbody");
  if (!tbody) return;

  try {
    // Fetch cadets from all three wings
    const wings = ["army", "navy", "air"];

    const results = await Promise.all(
      wings.map(async wing => {
        const cadets = await nccRequest(`/cadets/${wing}`);
        return cadets.map(cadet => ({ ...cadet, wing }));
      })
    );

    managedCadetsCache = results.flat();

    const search = (
      document.getElementById("cadetSearch")?.value || ""
    ).toLowerCase();

    const wingFilter =
      document.getElementById("cadetWingFilter")?.value || "all";

    let shown = managedCadetsCache.filter(cadet => {
      const matchesSearch =
        cadet.name.toLowerCase().includes(search) ||
        cadet.rank.toLowerCase().includes(search);

      const matchesWing =
        wingFilter === "all" || cadet.wing === wingFilter;

      return matchesSearch && matchesWing;
    });

    tbody.innerHTML = shown.length
      ? shown.map(cadet => `
          <tr>
            <td><strong>${nccEscape(cadet.name)}</strong></td>
            <td>${nccEscape(cadet.rank)}</td>
            <td>${Number(cadet.points).toLocaleString()}</td>
            <td>${Number(cadet.att).toFixed(1)}%</td>
            <td>${nccEscape(cadet.badge)}</td>
            <td>
              <button class="btn-outline-sm"
                onclick="editManagedCadet('${cadet.wing}', ${Number(cadet.id)})">
                <i class="fas fa-pen"></i> Edit
              </button>
              <button class="btn-outline-sm"
                onclick="deleteManagedCadet('${cadet.wing}', ${Number(cadet.id)})">
                <i class="fas fa-trash"></i> Delete
              </button>
            </td>
          </tr>
        `).join("")
      : `<tr><td colspan="6" style="text-align:center;padding:25px">
          No cadets found.
        </td></tr>`;

  } catch (error) {
    nccHandleError(error);
  }
}

// Load management records after the normal wing data loads
const nccOriginalLoadWingData = nccLoadWingData;

nccLoadWingData = async function() {
  await nccOriginalLoadWingData();
  await renderManagedCadets();
};
// Make Add Cadet popup functions available to HTML buttons
window.openAddCadetModal = function () {
  const modal = document.getElementById("addCadetModal");

  if (modal) {
    modal.style.display = "flex";
  } else {
    console.error("Add Cadet modal was not found.");
  }
};

window.closeAddCadetModal = function () {
  const modal = document.getElementById("addCadetModal");

  if (modal) {
    modal.style.display = "none";
  }
};

// ADD CADET FORM SUBMISSION
document.addEventListener("DOMContentLoaded", function () {

  const form = document.getElementById("addCadetForm");

  if (!form) {
    console.error("Add Cadet form not found!");
    return;
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("newCadetName").value.trim();
    const rank = document.getElementById("newCadetRank").value;
    const wing = document.getElementById("newCadetWing").value;
    const points = Number(document.getElementById("newCadetPoints").value);
    const att = Number(document.getElementById("newCadetAtt").value);
    const badge = document.getElementById("newCadetBadge").value;

    try {
      await nccRequest(`/cadets/${wing}`, {
        method: "POST",
        body: JSON.stringify({ name, rank, points, att, badge })
      });

      showToast("Cadet added successfully!", "success");
      form.reset();
      window.closeAddCadetModal();

      await renderManagedCadets();

    } catch (error) {
      console.error("Add cadet error:", error);
      nccHandleError(error);
    }
  });

  console.log("Add Cadet form listener attached successfully.");
});
// DELETE CADET
window.deleteManagedCadet = async function (wing, id) {

  const cadet = managedCadetsCache.find(
    c => c.wing === wing && Number(c.id) === Number(id)
  );

  if (!cadet) {
    showToast("Cadet not found.", "error");
    return;
  }

  const confirmDelete = confirm(
    `Are you sure you want to delete ${cadet.name}?`
  );

  if (!confirmDelete) return;

  try {
    await nccRequest(`/cadets/${wing}/${id}`, {
      method: "DELETE"
    });

    showToast("Cadet deleted successfully!", "success");

    await renderManagedCadets();

    if (typeof currentWing !== "undefined" && currentWing === wing) {
      await nccLoadWingData();
    }

  } catch (error) {
    console.error("Delete cadet error:", error);
    nccHandleError(error);
  }
};

// OPEN EDIT CADET MODAL
window.editManagedCadet = function (wing, id) {

  const cadet = managedCadetsCache.find(
    c => c.wing === wing && Number(c.id) === Number(id)
  );

  if (!cadet) {
    showToast("Cadet not found.", "error");
    return;
  }

  document.getElementById("editCadetId").value = cadet.id;
  document.getElementById("editCadetWing").value = wing;
  document.getElementById("editCadetName").value = cadet.name;
  document.getElementById("editCadetRank").value = cadet.rank;
  document.getElementById("editCadetWingDisplay").value =
    wing.toUpperCase();
  document.getElementById("editCadetPoints").value = cadet.points;
  document.getElementById("editCadetAtt").value = cadet.att;
  document.getElementById("editCadetBadge").value = cadet.badge;

  document.getElementById("editCadetModal").style.display = "flex";
};


// CLOSE EDIT MODAL
window.closeEditCadetModal = function () {
  document.getElementById("editCadetModal").style.display = "none";
};


// SAVE EDITED CADET
(() => {
  const form = document.getElementById("editCadetForm");

  if (!form) {
    console.error("Edit Cadet form not found!");
    return;
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const id = document.getElementById("editCadetId").value;
    const wing = document.getElementById("editCadetWing").value;

    const name = document.getElementById("editCadetName").value.trim();
    const rank = document.getElementById("editCadetRank").value;
    const points = Number(document.getElementById("editCadetPoints").value);
    const att = Number(document.getElementById("editCadetAtt").value);
    const badge = document.getElementById("editCadetBadge").value;

    try {
      await nccRequest(`/cadets/${wing}/${id}`, {
        method: "PUT",
        body: JSON.stringify({ name, rank, points, att, badge })
      });

      showToast("Cadet updated successfully!", "success");

      window.closeEditCadetModal();

      await renderManagedCadets();

      if (typeof currentWing !== "undefined" && currentWing === wing) {
        await nccLoadWingData();
      }

    } catch (error) {
      console.error("Edit cadet error:", error);
      nccHandleError(error);
    }
  });

  console.log("Edit Cadet form listener attached successfully.");
})();