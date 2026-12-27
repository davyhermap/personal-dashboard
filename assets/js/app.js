const API = {
  todos: "api/todos.php",
  vehicles: "api/vehicles.php",
  kuliah: "api/kuliah.php",
  homecare: "api/homecare.php"
};

async function api(url, data) {
  const headers = { "Content-Type": "application/json" };
  if (window.CSRF_TOKEN) headers["X-CSRF-Token"] = window.CSRF_TOKEN;
  const opts = data
    ? { method: "POST", headers, body: JSON.stringify(data) }
    : undefined;
  const res = await fetch(url, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); }
  catch (e) { throw new Error("Respons bukan JSON (" + res.status + "): " + text.slice(0, 180)); }
  if (!res.ok || (json && json.error)) {
    throw new Error((json && json.error) || ("HTTP " + res.status));
  }
  return json;
}

const state = { menu: "todo", vType: "motor", vehicles: [], selectedVehicleId: null, hcCat: "rayap", error: "" };
let serviceCache = [], kuliahCache = [], homecareCache = [], pendingDeleteAction = null;
let mapPickerInstance = null, mapPickerMarker = null, mapPickerTarget = "add", mapPickedLat = -6.2146, mapPickedLng = 106.8451;

function getModalInstance(id) {
  const el = document.getElementById(id);
  return (el && window.bootstrap) ? window.bootstrap.Modal.getOrCreateInstance(el) : null;
}

function openConfirmDelete(message, onConfirm) {
  const textEl = document.getElementById("confirmDeleteText");
  if (textEl) textEl.textContent = message;
  pendingDeleteAction = onConfirm;
  const modal = getModalInstance("confirmDeleteModal");
  if (modal) modal.show();
  else if (window.confirm(message)) onConfirm();
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function errorHtml() {
  if (!state.error) return "";
  return '<div class="alert alert-danger d-flex align-items-center gap-2 mb-3"><i class="bi bi-exclamation-triangle-fill"></i><div>' + esc(state.error) + "</div></div>";
}

function statusBadge(status) {
  const clean = String(status || "Terjadwal");
  const cls = clean.toLowerCase() === "selesai" ? "text-bg-success" : "text-bg-warning";
  return '<span class="badge ' + cls + '">' + esc(clean) + "</span>";
}

function todayIso() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function formatKm(val) {
  if (val === null || val === undefined || val === "") return "-";
  return Number(val).toLocaleString("id-ID") + " KM";
}

function buildGoogleMapsUrl(lat, lng, name) {
  if (lat != null && lng != null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(Number(lat) + "," + Number(lng));
  }
  return name ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name) : "https://www.google.com/maps";
}

function setMapPickerPoint(lat, lng, label) {
  mapPickedLat = Number(lat); mapPickedLng = Number(lng);
  const coordsEl = document.getElementById("mapPickedCoords");
  const nameEl = document.getElementById("mapPickedName");
  const gmapsBtn = document.getElementById("openExternalGmapsBtn");
  if (coordsEl) coordsEl.value = mapPickedLat.toFixed(6) + ", " + mapPickedLng.toFixed(6);
  if (nameEl && label) nameEl.value = label;
  if (gmapsBtn) gmapsBtn.href = buildGoogleMapsUrl(mapPickedLat, mapPickedLng, nameEl ? nameEl.value : "");
  if (mapPickerInstance && window.L) {
    if (!mapPickerMarker) {
      mapPickerMarker = window.L.marker([mapPickedLat, mapPickedLng], { draggable: true }).addTo(mapPickerInstance);
      mapPickerMarker.on("dragend", () => { const p = mapPickerMarker.getLatLng(); setMapPickerPoint(p.lat, p.lng); });
    } else mapPickerMarker.setLatLng([mapPickedLat, mapPickedLng]);
    mapPickerInstance.setView([mapPickedLat, mapPickedLng], 15);
  }
}

window.openMapPicker = function (target) {
  mapPickerTarget = target === "edit" ? "edit" : "add";
  const isEdit = mapPickerTarget === "edit";
  const currentName = (document.getElementById(isEdit ? "editServicePlaceName" : "splaceName") || {}).value || "";
  const latVal = (document.getElementById(isEdit ? "editServiceLat" : "slat") || {}).value;
  const lngVal = (document.getElementById(isEdit ? "editServiceLng" : "slng") || {}).value;
  const startLat = latVal ? Number(latVal) : -6.2146;
  const startLng = lngVal ? Number(lngVal) : 106.8451;
  const modalEl = document.getElementById("mapsPickerModal");
  const modal = getModalInstance("mapsPickerModal");
  if (!modal || !modalEl) return;
  modalEl.addEventListener("shown.bs.modal", function onShown() {
    modalEl.removeEventListener("shown.bs.modal", onShown);
    if (!mapPickerInstance && window.L) {
      mapPickerInstance = window.L.map("serviceMapPicker").setView([startLat, startLng], 14);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapPickerInstance);
      mapPickerInstance.on("click", (e) => setMapPickerPoint(e.latlng.lat, e.latlng.lng));
    }
    if (mapPickerInstance) mapPickerInstance.invalidateSize();
    setMapPickerPoint(startLat, startLng, currentName);
  });
  modal.show();
};

function syncSidebarActive() {
  const sidebar = document.getElementById("sidebarMenu") || document.querySelector("aside");
  if (!sidebar) return;
  sidebar.querySelectorAll("button[data-menu]").forEach((btn) => btn.classList.toggle("active", btn.dataset.menu === state.menu));
  sidebar.querySelectorAll(".nav-group").forEach((group) => {
    const toggle = group.querySelector(".nav-group-toggle");
    const collapseEl = group.querySelector(".collapse");
    const hasActive = Boolean(group.querySelector("button[data-menu].active"));
    if (toggle) { toggle.classList.toggle("has-active-child", hasActive); toggle.setAttribute("aria-expanded", hasActive ? "true" : "false"); }
    if (collapseEl && hasActive && window.bootstrap) window.bootstrap.Collapse.getOrCreateInstance(collapseEl, { toggle: false }).show();
  });
}

function resolveMenuState() {
  if (state.menu === "kendaraan-motor") { state.vType = "motor"; return "kendaraan"; }
  if (state.menu === "kendaraan-mobil") { state.vType = "mobil"; return "kendaraan"; }
  if (state.menu === "homecare-rayap") { state.hcCat = "rayap"; return "homecare"; }
  if (state.menu === "homecare-wc") { state.hcCat = "wc"; return "homecare"; }
  if (state.menu === "homecare-ac") { state.hcCat = "ac"; return "homecare"; }
  return state.menu;
}

async function render() {
  const app = document.getElementById("app");
  if (!app) return;
  syncSidebarActive();
  state.error = "";
  app.innerHTML = '<div class="text-muted py-4"><div class="spinner-border spinner-border-sm me-2"></div>Memuat data...</div>';
  const route = resolveMenuState();
  try {
    if (route === "todo") return await renderSimpleList(app, "To Do List", API.todos);
    if (route === "perkuliahan") return await renderKuliah(app);
    if (route === "kendaraan") return await renderKendaraan(app, state.vType);
    if (route === "homecare") return await renderHomeCare(app);
  } catch (err) {
    state.error = err.message;
    app.innerHTML = errorHtml();
  }
}

async function renderSimpleList(app, title, endpoint) {
  const rows = await api(endpoint + "?action=list");
  const bodyHtml = rows.length
    ? rows.map((r) => `<tr><td>${esc(r.content)}</td><td class="text-muted small">${esc(r.created_at)}</td><td><button type="button" class="btn btn-outline-danger btn-sm" onclick="delSimple('${endpoint}', ${Number(r.id)})"><i class="bi bi-trash"></i> Hapus</button></td></tr>`).join("")
    : '<tr><td colspan="3" class="text-center text-muted py-4">Belum ada data.</td></tr>';
  app.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h4 mb-0 fw-semibold">${esc(title)}</h2></div>${errorHtml()}<div class="card shadow-sm border-0 mb-3"><div class="card-body"><div class="input-group"><input id="txt" type="text" class="form-control" placeholder="Tulis catatan lalu tekan Tambah..."><button id="add" type="button" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>Tambah</button></div></div></div><div class="card shadow-sm border-0 flex-grow-1"><div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th>Catatan</th><th class="col-time">Waktu</th><th class="col-action">Aksi</th></tr></thead><tbody>${bodyHtml}</tbody></table></div></div>`;
  const input = document.getElementById("txt");
  const submit = async () => { const c = input.value.trim(); if (!c) return; await api(endpoint + "?action=add", { content: c }); render(); };
  document.getElementById("add").addEventListener("click", submit);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
}

window.delSimple = (endpoint, id) => openConfirmDelete("Hapus data ini?", async () => {
  try { await api(endpoint + "?action=delete", { id }); render(); }
  catch (err) { state.error = err.message; render(); }
});

async function renderKuliah(app) {
  const rows = await api(API.kuliah + "?action=list");
  kuliahCache = Array.isArray(rows) ? rows : [];
  const bodyHtml = kuliahCache.length
    ? kuliahCache.map((r, i) => {
        const linkHtml = r.upload_url ? `<a href="${esc(r.upload_url)}" target="_blank" rel="noopener" class="small text-decoration-none"><i class="bi bi-box-arrow-up-right me-1"></i>Buka Link</a>` : '<span class="text-muted">-</span>';
        return `<tr><td class="text-center">${i + 1}</td><td>${esc(r.content)}</td><td class="text-nowrap">${esc(r.deadline_date || "-")}</td><td>${esc(r.course_name || "-")}</td><td class="text-muted small text-nowrap">${esc(r.created_at || "-")}</td><td class="text-nowrap">${linkHtml}</td><td><div class="btn-group btn-group-sm"><button type="button" class="btn btn-outline-primary" onclick="editKuliah(${Number(r.id)})"><i class="bi bi-pencil"></i> Edit</button><button type="button" class="btn btn-outline-danger" onclick="delSimple('${API.kuliah}', ${Number(r.id)})"><i class="bi bi-trash"></i></button></div></td></tr>`;
      }).join("")
    : '<tr><td colspan="7" class="text-center text-muted py-4">Belum ada tugas kuliah.</td></tr>';
  app.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h4 mb-0 fw-semibold">Perkuliahan</h2></div>${errorHtml()}<div class="card shadow-sm border-0 mb-3"><div class="card-body"><div class="row g-2"><div class="col-md-5"><label class="form-label small mb-1">Tugas Kuliah *</label><input id="kTask" type="text" class="form-control" required></div><div class="col-md-3"><label class="form-label small mb-1">Dead Line</label><input id="kDeadline" type="date" class="form-control"></div><div class="col-md-4"><label class="form-label small mb-1">Mata Kuliah</label><input id="kCourse" type="text" class="form-control"></div><div class="col-md-9"><label class="form-label small mb-1">Link Upload</label><input id="kUrl" type="url" class="form-control"></div><div class="col-md-3 d-flex align-items-end"><button id="kAdd" type="button" class="btn btn-primary w-100"><i class="bi bi-plus-lg me-1"></i>Tambah</button></div></div></div></div><div class="card shadow-sm border-0 flex-grow-1"><div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th style="width:70px" class="text-center">Nomor</th><th>Tugas Kuliah</th><th class="col-date">Dead Line</th><th>Mata Kuliah</th><th class="col-time">Waktu Input</th><th>Link Upload</th><th class="col-service-action">Aksi</th></tr></thead><tbody>${bodyHtml}</tbody></table></div></div>`;
  document.getElementById("kAdd").addEventListener("click", async () => {
    const content = document.getElementById("kTask").value.trim();
    if (!content) return;
    await api(API.kuliah + "?action=add", { content, deadline_date: document.getElementById("kDeadline").value, course_name: document.getElementById("kCourse").value.trim(), upload_url: document.getElementById("kUrl").value.trim() });
    render();
  });
}

window.editKuliah = (id) => {
  const row = kuliahCache.find((item) => Number(item.id) === Number(id));
  if (!row) return;
  document.getElementById("editKuliahId").value = Number(row.id);
  document.getElementById("editKuliahTask").value = row.content || "";
  document.getElementById("editKuliahDeadline").value = row.deadline_date || "";
  document.getElementById("editKuliahCourse").value = row.course_name || "";
  document.getElementById("editKuliahUrl").value = row.upload_url || "";
  getModalInstance("editKuliahModal")?.show();
};

async function renderKendaraan(app, vehicleType) {
  const isMobil = vehicleType === "mobil";
  const label = isMobil ? "Mobil" : "Motor";
  const list = await api(API.vehicles + "?action=list&type=" + encodeURIComponent(vehicleType));
  state.vehicles = Array.isArray(list) ? list : [];
  if (state.selectedVehicleId && !state.vehicles.some((v) => Number(v.id) === Number(state.selectedVehicleId))) state.selectedVehicleId = null;
  const cardsHtml = state.vehicles.length
    ? '<div class="row g-3">' + state.vehicles.map((v) => `<div class="col-md-6 col-lg-4"><div class="card vehicle-card h-100 shadow-sm${Number(v.id) === Number(state.selectedVehicleId) ? " active" : ""}" onclick="selectVehicle(${Number(v.id)})"><div class="card-body d-flex justify-content-between align-items-start gap-2"><div><div class="fw-semibold">${esc(v.name)}</div><span class="badge text-bg-secondary mt-1">${esc(v.plate_number)}</span></div><div class="btn-group btn-group-sm" onclick="event.stopPropagation()"><button type="button" class="btn btn-outline-primary" onclick="editVehicle(${Number(v.id)})"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-outline-danger" onclick="deleteVehicle(${Number(v.id)})"><i class="bi bi-trash"></i></button></div></div></div></div>`).join("") + "</div>"
    : `<div class="alert alert-light border text-muted mb-0">Belum ada data ${esc(label.toLowerCase())}.</div>`;
  app.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h4 mb-0 fw-semibold">Kendaraan - ${esc(label)}</h2></div>${errorHtml()}<div class="card shadow-sm border-0 mb-3"><div class="card-body"><div class="row g-2"><div class="col-md-5"><input id="vname" type="text" class="form-control" placeholder="Nama ${esc(label.toLowerCase())}"></div><div class="col-md-4"><input id="vplate" type="text" class="form-control" placeholder="Plat nomor"></div><div class="col-md-3 d-grid"><button id="vadd" type="button" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>Simpan ${esc(label)}</button></div></div></div></div>${cardsHtml}<div id="serviceBox" class="mt-4"></div>`;
  document.getElementById("vadd").addEventListener("click", async () => {
    const name = document.getElementById("vname").value.trim(), plate_number = document.getElementById("vplate").value.trim();
    if (!name || !plate_number) return;
    await api(API.vehicles + "?action=add", { type: vehicleType, name, plate_number });
    render();
  });
  if (state.selectedVehicleId) await loadServices();
}

window.selectVehicle = async (id) => { state.selectedVehicleId = id; render(); };
window.editVehicle = (id) => {
  const v = state.vehicles.find((item) => Number(item.id) === Number(id));
  if (!v) return;
  document.getElementById("editVehicleId").value = Number(v.id);
  document.getElementById("editVehicleName").value = v.name || "";
  document.getElementById("editVehiclePlate").value = v.plate_number || "";
  getModalInstance("editVehicleModal")?.show();
};
window.deleteVehicle = (id) => openConfirmDelete("Hapus kendaraan ini?", async () => {
  await api(API.vehicles + "?action=delete", { id: Number(id) });
  if (Number(state.selectedVehicleId) === Number(id)) state.selectedVehicleId = null;
  render();
});

async function loadServices() {
  const v = state.vehicles.find((item) => Number(item.id) === Number(state.selectedVehicleId));
  const box = document.getElementById("serviceBox");
  if (!v || !box) return;
  const rows = await api(API.vehicles + "?action=services_list&vehicle_id=" + Number(v.id));
  serviceCache = Array.isArray(rows) ? rows : [];
  const bodyHtml = serviceCache.length
    ? serviceCache.map((r) => {
        const placeText = r.service_place_name || (r.service_lat && r.service_lng ? `${Number(r.service_lat).toFixed(5)}, ${Number(r.service_lng).toFixed(5)}` : "-");
        const mapsLink = r.service_place_url || (r.service_lat && r.service_lng ? buildGoogleMapsUrl(r.service_lat, r.service_lng, r.service_place_name) : "");
        const placeHtml = mapsLink ? `<div>${esc(placeText)}</div><a href="${esc(mapsLink)}" target="_blank" rel="noopener" class="small text-decoration-none"><i class="bi bi-box-arrow-up-right"></i> Google Maps</a>` : esc(placeText);
        return `<tr><td class="text-nowrap">${esc(r.service_date || r.created_at || "-")}</td><td>${esc(r.service_note)}</td><td class="text-nowrap">${esc(formatKm(r.oil_km_current))}</td><td class="text-nowrap">${esc(formatKm(r.oil_km_next))}</td><td>${placeHtml}</td><td><div class="btn-group btn-group-sm"><button type="button" class="btn btn-outline-primary" onclick="editService(${Number(r.id)})"><i class="bi bi-pencil"></i> Edit</button><button type="button" class="btn btn-outline-danger" onclick="deleteService(${Number(r.id)})"><i class="bi bi-trash"></i> Hapus</button></div></td></tr>`;
      }).join("")
    : '<tr><td colspan="6" class="text-center text-muted py-3">Belum ada catatan service.</td></tr>';
  box.innerHTML = `<div class="card shadow-sm border-0 flex-grow-1"><div class="card-header bg-white fw-semibold"><i class="bi bi-wrench-adjustable me-2"></i>Riwayat Service: ${esc(v.name)} (${esc(v.plate_number)})</div><div class="card-body"><div class="row g-2 mb-3"><div class="col-md-4"><label class="form-label small mb-1">Tanggal Service</label><div class="input-group"><input id="sdate" type="date" class="form-control" value="${todayIso()}"><button id="stoday" type="button" class="btn btn-outline-secondary">Today</button></div></div><div class="col-md-8"><label class="form-label small mb-1">Catatan Service</label><input id="snote" type="text" class="form-control"></div><div class="col-md-3"><label class="form-label small mb-1">KM Oli Saat Ini</label><input id="skmCurrent" type="number" min="0" class="form-control"></div><div class="col-md-3"><label class="form-label small mb-1">KM Oli Waktu Ganti</label><input id="skmNext" type="number" min="0" class="form-control"></div><div class="col-md-4"><label class="form-label small mb-1">Tempat Service</label><div class="input-group"><input id="splaceName" type="text" class="form-control"><button type="button" class="btn btn-outline-primary" onclick="openMapPicker('add')"><i class="bi bi-geo-alt"></i> Maps</button></div></div><div class="col-md-2 d-flex align-items-end"><button id="sadd" type="button" class="btn btn-primary w-100">Tambah</button></div><input id="splaceUrl" type="hidden"><input id="slat" type="hidden"><input id="slng" type="hidden"></div><div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th class="col-date">Tanggal Service</th><th>Catatan Service</th><th>KM Oli Saat Ini</th><th>KM Oli Waktu Ganti</th><th>Tempat Service</th><th class="col-service-action">Aksi</th></tr></thead><tbody>${bodyHtml}</tbody></table></div></div></div>`;
  document.getElementById("stoday").addEventListener("click", () => { document.getElementById("sdate").value = todayIso(); });
  document.getElementById("sadd").addEventListener("click", async () => {
    const service_note = document.getElementById("snote").value.trim();
    if (!service_note) return;
    await api(API.vehicles + "?action=services_add", {
      vehicle_id: Number(v.id), service_date: document.getElementById("sdate").value || todayIso(), service_note,
      oil_km_current: document.getElementById("skmCurrent").value === "" ? null : Number(document.getElementById("skmCurrent").value),
      oil_km_next: document.getElementById("skmNext").value === "" ? null : Number(document.getElementById("skmNext").value),
      service_place_name: document.getElementById("splaceName").value.trim(),
      service_place_url: document.getElementById("splaceUrl").value.trim(),
      service_lat: document.getElementById("slat").value === "" ? null : Number(document.getElementById("slat").value),
      service_lng: document.getElementById("slng").value === "" ? null : Number(document.getElementById("slng").value)
    });
    await loadServices();
  });
}

window.editService = (id) => {
  const r = serviceCache.find((item) => Number(item.id) === Number(id));
  if (!r) return;
  document.getElementById("editServiceId").value = Number(r.id);
  document.getElementById("editServiceDate").value = r.service_date || todayIso();
  document.getElementById("editServiceNote").value = r.service_note || "";
  document.getElementById("editOilKmCurrent").value = r.oil_km_current ?? "";
  document.getElementById("editOilKmNext").value = r.oil_km_next ?? "";
  document.getElementById("editServicePlaceName").value = r.service_place_name || "";
  document.getElementById("editServicePlaceUrl").value = r.service_place_url || "";
  document.getElementById("editServiceLat").value = r.service_lat ?? "";
  document.getElementById("editServiceLng").value = r.service_lng ?? "";
  getModalInstance("editServiceModal")?.show();
};
window.deleteService = (id) => openConfirmDelete("Hapus riwayat service ini?", async () => {
  await api(API.vehicles + "?action=services_delete", { id: Number(id) });
  await loadServices();
});

async function renderHomeCare(app) {
  const labels = { rayap: "Jadwal Semprot Rayap", wc: "Jadwal Sedot WC", ac: "Jadwal Cuci AC" };
  const rows = await api(API.homecare + "?action=list&category=" + encodeURIComponent(state.hcCat));
  homecareCache = Array.isArray(rows) ? rows : [];
  const bodyHtml = homecareCache.length
    ? homecareCache.map((r) => `<tr><td class="text-nowrap">${esc(r.schedule_date || "-")}</td><td class="text-nowrap">${esc(r.next_schedule_date || "-")}</td><td>${esc(r.notes)}</td><td>${esc(r.vendor_contact || "-")}</td><td>${statusBadge(r.status)}</td><td><div class="btn-group btn-group-sm"><button type="button" class="btn btn-outline-primary" onclick="editHomecare(${Number(r.id)})"><i class="bi bi-pencil"></i> Edit</button><button type="button" class="btn btn-outline-danger" onclick="delSimple('${API.homecare}', ${Number(r.id)})"><i class="bi bi-trash"></i></button></div></td></tr>`).join("")
    : '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada jadwal.</td></tr>';
  app.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h4 mb-0 fw-semibold">Home Care - ${esc(labels[state.hcCat])}</h2></div>${errorHtml()}<div class="card shadow-sm border-0 mb-3"><div class="card-body"><div class="row g-2"><div class="col-md-3"><label class="form-label small mb-1">Jadwal Pelaksanaan</label><input type="date" id="hcdate" class="form-control"></div><div class="col-md-3"><label class="form-label small mb-1">Jadwal Berikutnya</label><input type="date" id="hcnextdate" class="form-control"></div><div class="col-md-4"><label class="form-label small mb-1">Catatan</label><input id="hcnotes" type="text" class="form-control"></div><div class="col-md-2"><label class="form-label small mb-1">Status</label><select id="hcstatus" class="form-select"><option value="Terjadwal">Terjadwal</option><option value="Selesai">Selesai</option></select></div><div class="col-md-6"><label class="form-label small mb-1">Kontak Vendor</label><input id="hcvendor" type="text" class="form-control"></div><div class="col-md-6 d-flex align-items-end"><button id="hcadd" type="button" class="btn btn-primary w-100">Tambah</button></div></div></div></div><div class="card shadow-sm border-0 flex-grow-1"><div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th class="col-date">Jadwal Pelaksanaan</th><th class="col-date">Jadwal Berikutnya</th><th>Catatan</th><th>Kontak Vendor</th><th class="col-status">Status</th><th class="col-service-action">Aksi</th></tr></thead><tbody>${bodyHtml}</tbody></table></div></div>`;
  document.getElementById("hcadd").addEventListener("click", async () => {
    const notes = document.getElementById("hcnotes").value.trim();
    if (!notes) return;
    await api(API.homecare + "?action=add&category=" + encodeURIComponent(state.hcCat), {
      schedule_date: document.getElementById("hcdate").value, next_schedule_date: document.getElementById("hcnextdate").value,
      notes, vendor_contact: document.getElementById("hcvendor").value.trim(), status: document.getElementById("hcstatus").value
    });
    render();
  });
}

window.editHomecare = (id) => {
  const r = homecareCache.find((item) => Number(item.id) === Number(id));
  if (!r) return;
  document.getElementById("editHcId").value = Number(r.id);
  document.getElementById("editHcDate").value = r.schedule_date || "";
  document.getElementById("editHcNextDate").value = r.next_schedule_date || "";
  document.getElementById("editHcNotes").value = r.notes || "";
  document.getElementById("editHcVendor").value = r.vendor_contact || "";
  document.getElementById("editHcStatus").value = r.status || "Terjadwal";
  getModalInstance("editHomecareModal")?.show();
};

document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebarMenu") || document.querySelector("aside");
  sidebar?.addEventListener("click", (e) => {
    if (e.target.closest(".nav-group-toggle")) return;
    const btn = e.target.closest("button[data-menu]");
    if (!btn) return;
    state.menu = btn.dataset.menu; state.selectedVehicleId = null; state.error = "";
    syncSidebarActive(); render();
  });
  document.getElementById("editServiceTodayBtn")?.addEventListener("click", () => { document.getElementById("editServiceDate").value = todayIso(); });
  document.getElementById("mapSearchBtn")?.addEventListener("click", async () => {
    const q = (document.getElementById("mapSearchInput")?.value || "").trim();
    if (!q) return;
    const data = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q))).json();
    if (Array.isArray(data) && data[0]) setMapPickerPoint(data[0].lat, data[0].lon, data[0].display_name.split(",")[0]);
  });
  document.getElementById("applyMapLocationBtn")?.addEventListener("click", () => {
    const name = (document.getElementById("mapPickedName")?.value || "").trim();
    const isEdit = mapPickerTarget === "edit";
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    setVal(isEdit ? "editServicePlaceName" : "splaceName", name || `${mapPickedLat.toFixed(5)}, ${mapPickedLng.toFixed(5)}`);
    setVal(isEdit ? "editServicePlaceUrl" : "splaceUrl", buildGoogleMapsUrl(mapPickedLat, mapPickedLng, name));
    setVal(isEdit ? "editServiceLat" : "slat", mapPickedLat);
    setVal(isEdit ? "editServiceLng" : "slng", mapPickedLng);
    getModalInstance("mapsPickerModal")?.hide();
  });
  document.getElementById("editVehicleForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await api(API.vehicles + "?action=update", { id: Number(document.getElementById("editVehicleId").value), name: document.getElementById("editVehicleName").value.trim(), plate_number: document.getElementById("editVehiclePlate").value.trim() });
    getModalInstance("editVehicleModal")?.hide(); render();
  });
  document.getElementById("editServiceForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await api(API.vehicles + "?action=services_update", {
      id: Number(document.getElementById("editServiceId").value), service_date: document.getElementById("editServiceDate").value || todayIso(),
      service_note: document.getElementById("editServiceNote").value.trim(),
      oil_km_current: document.getElementById("editOilKmCurrent").value === "" ? null : Number(document.getElementById("editOilKmCurrent").value),
      oil_km_next: document.getElementById("editOilKmNext").value === "" ? null : Number(document.getElementById("editOilKmNext").value),
      service_place_name: document.getElementById("editServicePlaceName").value.trim(),
      service_place_url: document.getElementById("editServicePlaceUrl").value.trim(),
      service_lat: document.getElementById("editServiceLat").value === "" ? null : Number(document.getElementById("editServiceLat").value),
      service_lng: document.getElementById("editServiceLng").value === "" ? null : Number(document.getElementById("editServiceLng").value)
    });
    getModalInstance("editServiceModal")?.hide(); await loadServices();
  });
  document.getElementById("editKuliahForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await api(API.kuliah + "?action=update", { id: Number(document.getElementById("editKuliahId").value), content: document.getElementById("editKuliahTask").value.trim(), deadline_date: document.getElementById("editKuliahDeadline").value, course_name: document.getElementById("editKuliahCourse").value.trim(), upload_url: document.getElementById("editKuliahUrl").value.trim() });
    getModalInstance("editKuliahModal")?.hide(); render();
  });
  document.getElementById("editHomecareForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await api(API.homecare + "?action=update", { id: Number(document.getElementById("editHcId").value), schedule_date: document.getElementById("editHcDate").value, next_schedule_date: document.getElementById("editHcNextDate").value, notes: document.getElementById("editHcNotes").value.trim(), vendor_contact: document.getElementById("editHcVendor").value.trim(), status: document.getElementById("editHcStatus").value });
    getModalInstance("editHomecareModal")?.hide(); render();
  });
  document.getElementById("confirmDeleteBtn")?.addEventListener("click", async () => {
    const action = pendingDeleteAction; pendingDeleteAction = null;
    getModalInstance("confirmDeleteModal")?.hide();
    if (typeof action === "function") await action();
  });
  render();
});