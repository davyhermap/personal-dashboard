const API = {
  todos: "api/todos.php",
  vehicles: "api/vehicles.php",
  kuliah: "api/kuliah.php",
  homecare: "api/homecare.php"
};

async function api(url, data) {
  const opts = data
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }
    : undefined;

  const res = await fetch(url, opts);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error("Respons bukan JSON (" + res.status + "): " + text.slice(0, 180));
  }
  if (!res.ok || (json && json.error)) {
    throw new Error((json && json.error) || ("HTTP " + res.status));
  }
  return json;
}

const state = {
  menu: "todo",
  vType: "motor",
  vehicles: [],
  selectedVehicleId: null,
  hcCat: "rayap",
  error: ""
};

let serviceCache = [];
let kuliahCache = [];
let homecareCache = [];
let pendingDeleteAction = null;

let mapPickerInstance = null;
let mapPickerMarker = null;
let mapPickerTarget = "add";
let mapPickedLat = -6.2146;
let mapPickedLng = 106.8451;

function getModalInstance(id) {
  const el = document.getElementById(id);
  if (!el || !window.bootstrap) return null;
  return window.bootstrap.Modal.getOrCreateInstance(el);
}

function openConfirmDelete(message, onConfirm) {
  const textEl = document.getElementById("confirmDeleteText");
  if (textEl) textEl.textContent = message;
  pendingDeleteAction = onConfirm;
  const modal = getModalInstance("confirmDeleteModal");
  if (modal) {
    modal.show();
  } else if (window.confirm(message)) {
    onConfirm();
  }
}

function esc(s) {
  const amp = String.fromCharCode(38);
  const lt  = String.fromCharCode(60);
  const gt  = String.fromCharCode(62);
  const dq  = String.fromCharCode(34);
  const sq  = String.fromCharCode(39);

  return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
    if (m === amp) return amp + "amp;";
    if (m === lt)  return amp + "lt;";
    if (m === gt)  return amp + "gt;";
    if (m === dq)  return amp + "quot;";
    if (m === sq)  return amp + "#39;";
    return m;
  });
}

function errorHtml() {
  if (!state.error) return "";
  return (
    '<div class="alert alert-danger d-flex align-items-center gap-2 mb-3" role="alert">' +
    '<i class="bi bi-exclamation-triangle-fill"></i>' +
    "<div>" + esc(state.error) + "</div>" +
    "</div>"
  );
}

function statusBadge(status) {
  const clean = String(status || "Terjadwal");
  const cls = clean.toLowerCase() === "selesai" ? "text-bg-success" : "text-bg-warning";
  return '<span class="badge ' + cls + '">' + esc(clean) + "</span>";
}

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function formatKm(val) {
  if (val === null || val === undefined || val === "") return "-";
  return Number(val).toLocaleString("id-ID") + " KM";
}

function buildGoogleMapsUrl(lat, lng, name) {
  if (lat != null && lng != null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(Number(lat) + "," + Number(lng));
  }
  if (name) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name);
  }
  return "https://www.google.com/maps";
}

function setMapPickerPoint(lat, lng, label) {
  mapPickedLat = Number(lat);
  mapPickedLng = Number(lng);
  const coordsEl = document.getElementById("mapPickedCoords");
  const nameEl = document.getElementById("mapPickedName");
  const gmapsBtn = document.getElementById("openExternalGmapsBtn");

  if (coordsEl) coordsEl.value = mapPickedLat.toFixed(6) + ", " + mapPickedLng.toFixed(6);
  if (nameEl && label) nameEl.value = label;
  if (gmapsBtn) gmapsBtn.href = buildGoogleMapsUrl(mapPickedLat, mapPickedLng, nameEl ? nameEl.value : "");

  if (mapPickerInstance && window.L) {
    if (!mapPickerMarker) {
      mapPickerMarker = window.L.marker([mapPickedLat, mapPickedLng], { draggable: true }).addTo(mapPickerInstance);
      mapPickerMarker.on("dragend", function () {
        const pos = mapPickerMarker.getLatLng();
        setMapPickerPoint(pos.lat, pos.lng);
      });
    } else {
      mapPickerMarker.setLatLng([mapPickedLat, mapPickedLng]);
    }
    mapPickerInstance.setView([mapPickedLat, mapPickedLng], 15);
  }
}

window.openMapPicker = function (target) {
  mapPickerTarget = target === "edit" ? "edit" : "add";
  const isEdit = mapPickerTarget === "edit";
  const nameInput = document.getElementById(isEdit ? "editServicePlaceName" : "splaceName");
  const latInput = document.getElementById(isEdit ? "editServiceLat" : "slat");
  const lngInput = document.getElementById(isEdit ? "editServiceLng" : "slng");

  const currentName = nameInput ? nameInput.value : "";
  const startLat = latInput && latInput.value ? Number(latInput.value) : -6.2146;
  const startLng = lngInput && lngInput.value ? Number(lngInput.value) : 106.8451;

  const modalEl = document.getElementById("mapsPickerModal");
  const modal = getModalInstance("mapsPickerModal");
  if (!modal || !modalEl) return;

  modalEl.addEventListener("shown.bs.modal", function onShown() {
    modalEl.removeEventListener("shown.bs.modal", onShown);
    if (!mapPickerInstance && window.L) {
      mapPickerInstance = window.L.map("serviceMapPicker").setView([startLat, startLng], 14);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap"
      }).addTo(mapPickerInstance);
      mapPickerInstance.on("click", function (e) {
        setMapPickerPoint(e.latlng.lat, e.latlng.lng);
      });
    }
    if (mapPickerInstance) {
      mapPickerInstance.invalidateSize();
    }
    setMapPickerPoint(startLat, startLng, currentName);
  });

  modal.show();
};

function syncSidebarActive() {
  const sidebar = document.getElementById("sidebarMenu") || document.querySelector("aside");
  if (!sidebar) return;

  sidebar.querySelectorAll("button[data-menu]").forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.menu === state.menu);
  });

  sidebar.querySelectorAll(".nav-group").forEach(function (group) {
    const toggle = group.querySelector(".nav-group-toggle");
    const collapseEl = group.querySelector(".collapse");
    const hasActive = Boolean(group.querySelector("button[data-menu].active"));

    if (toggle) {
      toggle.classList.toggle("has-active-child", hasActive);
      toggle.setAttribute("aria-expanded", hasActive ? "true" : "false");
    }

    if (collapseEl && hasActive) {
      if (window.bootstrap) {
        window.bootstrap.Collapse.getOrCreateInstance(collapseEl, { toggle: false }).show();
      } else {
        collapseEl.classList.add("show");
      }
    }
  });
}

function resolveMenuState() {
  if (state.menu === "kendaraan-motor") {
    state.vType = "motor";
    return "kendaraan";
  }
  if (state.menu === "kendaraan-mobil") {
    state.vType = "mobil";
    return "kendaraan";
  }
  if (state.menu === "homecare-rayap") {
    state.hcCat = "rayap";
    return "homecare";
  }
  if (state.menu === "homecare-wc") {
    state.hcCat = "wc";
    return "homecare";
  }
  if (state.menu === "homecare-ac") {
    state.hcCat = "ac";
    return "homecare";
  }
  return state.menu;
}

async function render() {
  const app = document.getElementById("app");
  if (!app) return;
  syncSidebarActive();
  state.error = "";
  app.innerHTML =
    '<div class="text-muted py-4"><div class="spinner-border spinner-border-sm me-2"></div>Memuat data...</div>';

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
    ? rows.map(function (r) {
        return (
          "<tr>" +
          "<td>" + esc(r.content) + "</td>" +
          '<td class="text-muted small">' + esc(r.created_at) + "</td>" +
          '<td><button type="button" class="btn btn-outline-danger btn-sm" onclick="delSimple(\'' + endpoint + "', " + Number(r.id) + ')"><i class="bi bi-trash"></i> Hapus</button></td>' +
          "</tr>"
        );
      }).join("")
    : '<tr><td colspan="3" class="text-center text-muted py-4">Belum ada data.</td></tr>';

  app.innerHTML =
    '<div class="d-flex justify-content-between align-items-center mb-3">' +
    '<h2 class="h4 mb-0 fw-semibold">' + esc(title) + "</h2>" +
    "</div>" +
    errorHtml() +
    '<div class="card shadow-sm border-0 mb-3">' +
    '<div class="card-body">' +
    '<div class="input-group">' +
    '<input id="txt" type="text" class="form-control" placeholder="Tulis catatan lalu tekan Tambah...">' +
    '<button id="add" type="button" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>Tambah</button>' +
    "</div>" +
    "</div></div>" +
    '<div class="card shadow-sm border-0"><div class="table-responsive">' +
    '<table class="table table-hover table-bordered align-middle mb-0">' +
    '<thead class="table-light"><tr><th>Catatan</th><th class="col-time">Waktu</th><th class="col-action">Aksi</th></tr></thead>' +
    "<tbody>" + bodyHtml + "</tbody></table></div></div>";

  const input = document.getElementById("txt");
  const submit = async function () {
    const content = input.value.trim();
    if (!content) return;
    await api(endpoint + "?action=add", { content: content });
    render();
  };
  document.getElementById("add").addEventListener("click", submit);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") submit();
  });
}

window.delSimple = async function (endpoint, id) {
  openConfirmDelete("Hapus data ini?", async function () {
    try {
      await api(endpoint + "?action=delete", { id: id });
      render();
    } catch (err) {
      state.error = err.message;
      render();
    }
  });
};

async function renderKuliah(app) {
  const rows = await api(API.kuliah + "?action=list");
  kuliahCache = Array.isArray(rows) ? rows : [];

  const bodyHtml = kuliahCache.length
    ? kuliahCache.map(function (r, idx) {
        const linkHtml = r.upload_url
          ? '<a href="' + esc(r.upload_url) + '" target="_blank" rel="noopener" class="small text-decoration-none"><i class="bi bi-box-arrow-up-right me-1"></i>Buka Link</a>'
          : '<span class="text-muted">-</span>';

        return (
          "<tr>" +
          '<td class="text-center">' + (idx + 1) + "</td>" +
          "<td>" + esc(r.content) + "</td>" +
          '<td class="text-nowrap">' + esc(r.deadline_date || "-") + "</td>" +
          "<td>" + esc(r.course_name || "-") + "</td>" +
          '<td class="text-muted small text-nowrap">' + esc(r.created_at || "-") + "</td>" +
          '<td class="text-nowrap">' + linkHtml + "</td>" +
          '<td><div class="btn-group btn-group-sm">' +
          '<button type="button" class="btn btn-outline-primary" onclick="editKuliah(' + Number(r.id) + ')"><i class="bi bi-pencil"></i> Edit</button>' +
          '<button type="button" class="btn btn-outline-danger" onclick="delSimple(\'' + API.kuliah + "', " + Number(r.id) + ')"><i class="bi bi-trash"></i></button>' +
          "</div></td>" +
          "</tr>"
        );
      }).join("")
    : '<tr><td colspan="7" class="text-center text-muted py-4">Belum ada tugas kuliah.</td></tr>';

  app.innerHTML =
    '<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h4 mb-0 fw-semibold">Perkuliahan</h2></div>' +
    errorHtml() +
    '<div class="card shadow-sm border-0 mb-3"><div class="card-body">' +
    '<div class="row g-2">' +
    '<div class="col-md-5"><label class="form-label small mb-1">Tugas Kuliah *</label>' +
    '<input id="kTask" type="text" class="form-control" placeholder="Wajib diisi..." required></div>' +
    '<div class="col-md-3"><label class="form-label small mb-1">Dead Line</label>' +
    '<input id="kDeadline" type="date" class="form-control"></div>' +
    '<div class="col-md-4"><label class="form-label small mb-1">Mata Kuliah</label>' +
    '<input id="kCourse" type="text" class="form-control" placeholder="Opsional"></div>' +
    '<div class="col-md-9"><label class="form-label small mb-1">Link Upload</label>' +
    '<input id="kUrl" type="url" class="form-control" placeholder="https://drive.google.com/... (opsional)"></div>' +
    '<div class="col-md-3 d-flex align-items-end">' +
    '<button id="kAdd" type="button" class="btn btn-primary w-100"><i class="bi bi-plus-lg me-1"></i>Tambah</button></div>' +
    "</div></div></div>" +
    '<div class="card shadow-sm border-0"><div class="table-responsive">' +
    '<table class="table table-hover table-bordered align-middle mb-0">' +
    '<thead class="table-light"><tr>' +
    '<th style="width:70px" class="text-center">Nomor</th>' +
    "<th>Tugas Kuliah</th>" +
    '<th class="col-date">Dead Line</th>' +
    "<th>Mata Kuliah</th>" +
    '<th class="col-time">Waktu Input</th>' +
    "<th>Link Upload</th>" +
    '<th class="col-service-action">Aksi</th>' +
    "</tr></thead><tbody>" + bodyHtml + "</tbody></table></div></div>";

  document.getElementById("kAdd").addEventListener("click", async function () {
    const content = document.getElementById("kTask").value.trim();
    if (!content) {
      document.getElementById("kTask").focus();
      return;
    }
    try {
      await api(API.kuliah + "?action=add", {
        content: content,
        deadline_date: document.getElementById("kDeadline").value,
        course_name: document.getElementById("kCourse").value.trim(),
        upload_url: document.getElementById("kUrl").value.trim()
      });
      render();
    } catch (err) {
      state.error = err.message;
      render();
    }
  });
}

window.editKuliah = function (id) {
  const row = kuliahCache.find(function (item) { return Number(item.id) === Number(id); });
  if (!row) return;
  document.getElementById("editKuliahId").value = Number(row.id);
  document.getElementById("editKuliahTask").value = row.content || "";
  document.getElementById("editKuliahDeadline").value = row.deadline_date || "";
  document.getElementById("editKuliahCourse").value = row.course_name || "";
  document.getElementById("editKuliahUrl").value = row.upload_url || "";
  const modal = getModalInstance("editKuliahModal");
  if (modal) modal.show();
};

async function renderKendaraan(app, vehicleType) {
  const isMobil = vehicleType === "mobil";
  const label = isMobil ? "Mobil" : "Motor";
  const list = await api(API.vehicles + "?action=list&type=" + encodeURIComponent(vehicleType));
  state.vehicles = Array.isArray(list) ? list : [];

  if (
    state.selectedVehicleId &&
    !state.vehicles.some(function (v) { return Number(v.id) === Number(state.selectedVehicleId); })
  ) {
    state.selectedVehicleId = null;
  }

  const cardsHtml = state.vehicles.length
    ? '<div class="row g-3">' +
      state.vehicles.map(function (v) {
        const active = Number(v.id) === Number(state.selectedVehicleId) ? " active" : "";
        return (
          '<div class="col-md-6 col-lg-4">' +
          '<div class="card vehicle-card h-100 shadow-sm' + active + '" onclick="selectVehicle(' + Number(v.id) + ')">' +
          '<div class="card-body d-flex justify-content-between align-items-start gap-2">' +
          '<div><div class="fw-semibold">' + esc(v.name) + "</div>" +
          '<span class="badge text-bg-secondary mt-1">' + esc(v.plate_number) + "</span></div>" +
          '<div class="btn-group btn-group-sm" onclick="event.stopPropagation()">' +
          '<button type="button" class="btn btn-outline-primary" onclick="editVehicle(' + Number(v.id) + ')"><i class="bi bi-pencil"></i></button>' +
          '<button type="button" class="btn btn-outline-danger" onclick="deleteVehicle(' + Number(v.id) + ')"><i class="bi bi-trash"></i></button>' +
          "</div></div></div></div>"
        );
      }).join("") +
      "</div>"
    : '<div class="alert alert-light border text-muted mb-0">Belum ada data ' + esc(label.toLowerCase()) + ".</div>";

  app.innerHTML =
    '<div class="d-flex justify-content-between align-items-center mb-3">' +
    '<h2 class="h4 mb-0 fw-semibold">Kendaraan - ' + esc(label) + "</h2></div>" +
    errorHtml() +
    '<div class="card shadow-sm border-0 mb-3"><div class="card-body">' +
    '<div class="row g-2">' +
    '<div class="col-md-5"><input id="vname" type="text" class="form-control" placeholder="' +
    (isMobil ? "Nama mobil (mis. Toyota Yaris)" : "Nama motor (mis. Honda PCX 160)") + '"></div>' +
    '<div class="col-md-4"><input id="vplate" type="text" class="form-control" placeholder="Plat nomor (mis. B 1234 XYZ)"></div>' +
    '<div class="col-md-3 d-grid"><button id="vadd" type="button" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>Simpan ' + esc(label) + "</button></div>" +
    "</div></div></div>" +
    cardsHtml +
    '<div id="serviceBox" class="mt-4"></div>';

  document.getElementById("vadd").addEventListener("click", async function () {
    const name = document.getElementById("vname").value.trim();
    const plate_number = document.getElementById("vplate").value.trim();
    if (!name || !plate_number) return;
    await api(API.vehicles + "?action=add", { type: vehicleType, name: name, plate_number: plate_number });
    render();
  });

  if (state.selectedVehicleId) {
    await loadServices();
  }
}

window.selectVehicle = async function (id) {
  state.selectedVehicleId = id;
  document.querySelectorAll(".vehicle-card").forEach(function (el, idx) {
    el.classList.toggle("active", Number(state.vehicles[idx] && state.vehicles[idx].id) === Number(id));
  });
  await loadServices();
};

window.editVehicle = function (id) {
  const v = state.vehicles.find(function (item) { return Number(item.id) === Number(id); });
  if (!v) return;
  document.getElementById("editVehicleId").value = Number(v.id);
  document.getElementById("editVehicleName").value = v.name || "";
  document.getElementById("editVehiclePlate").value = v.plate_number || "";
  const modal = getModalInstance("editVehicleModal");
  if (modal) modal.show();
};

window.deleteVehicle = function (id) {
  const v = state.vehicles.find(function (item) { return Number(item.id) === Number(id); });
  const label = v ? v.name + " (" + v.plate_number + ")" : "kendaraan ini";
  openConfirmDelete(
    "Hapus " + label + "? Riwayat service terkait juga akan terhapus.",
    async function () {
      try {
        await api(API.vehicles + "?action=delete", { id: Number(id) });
        if (Number(state.selectedVehicleId) === Number(id)) {
          state.selectedVehicleId = null;
        }
        render();
      } catch (err) {
        state.error = err.message;
        render();
      }
    }
  );
};

async function loadServices() {
  const v = state.vehicles.find(function (item) { return Number(item.id) === Number(state.selectedVehicleId); });
  const box = document.getElementById("serviceBox");
  if (!v || !box) return;

  const rows = await api(API.vehicles + "?action=services_list&vehicle_id=" + Number(v.id));
  serviceCache = Array.isArray(rows) ? rows : [];

  const bodyHtml = serviceCache.length
    ? serviceCache.map(function (r) {
        const placeText = r.service_place_name || (r.service_lat && r.service_lng ? Number(r.service_lat).toFixed(5) + ", " + Number(r.service_lng).toFixed(5) : "-");
        const mapsLink = r.service_place_url || (r.service_lat && r.service_lng ? buildGoogleMapsUrl(r.service_lat, r.service_lng, r.service_place_name) : "");
        const placeHtml = mapsLink
          ? "<div>" + esc(placeText) + '</div><a href="' + esc(mapsLink) + '" target="_blank" rel="noopener" class="small text-decoration-none"><i class="bi bi-box-arrow-up-right"></i> Google Maps</a>'
          : esc(placeText);

        return (
          "<tr>" +
          '<td class="text-nowrap">' + esc(r.service_date || r.created_at || "-") + "</td>" +
          "<td>" + esc(r.service_note) + "</td>" +
          '<td class="text-nowrap">' + esc(formatKm(r.oil_km_current)) + "</td>" +
          '<td class="text-nowrap">' + esc(formatKm(r.oil_km_next)) + "</td>" +
          "<td>" + placeHtml + "</td>" +
          '<td><div class="btn-group btn-group-sm">' +
          '<button type="button" class="btn btn-outline-primary" onclick="editService(' + Number(r.id) + ')"><i class="bi bi-pencil"></i> Edit</button>' +
          '<button type="button" class="btn btn-outline-danger" onclick="deleteService(' + Number(r.id) + ')"><i class="bi bi-trash"></i> Hapus</button>' +
          "</div></td>" +
          "</tr>"
        );
      }).join("")
    : '<tr><td colspan="6" class="text-center text-muted py-3">Belum ada catatan service.</td></tr>';

  box.innerHTML =
    '<div class="card shadow-sm border-0">' +
    '<div class="card-header bg-white fw-semibold">' +
    '<i class="bi bi-wrench-adjustable me-2"></i>Riwayat Service: ' + esc(v.name) + " (" + esc(v.plate_number) + ")" +
    "</div>" +
    '<div class="card-body">' +
    '<div class="row g-2 mb-3">' +
    '<div class="col-md-4"><label class="form-label small mb-1">Tanggal Service</label><div class="input-group">' +
    '<input id="sdate" type="date" class="form-control" value="' + todayIso() + '">' +
    '<button id="stoday" type="button" class="btn btn-outline-secondary">Today</button>' +
    "</div></div>" +
    '<div class="col-md-8"><label class="form-label small mb-1">Catatan Service</label>' +
    '<input id="snote" type="text" class="form-control" placeholder="Catatan service (mis. Ganti oli mesin + CVT)"></div>' +
    '<div class="col-md-3"><label class="form-label small mb-1">Kilometer Oli Saat Ini</label>' +
    '<input id="skmCurrent" type="number" min="0" step="1" class="form-control" placeholder="KM"></div>' +
    '<div class="col-md-3"><label class="form-label small mb-1">Kilometer Oli Waktu Ganti</label>' +
    '<input id="skmNext" type="number" min="0" step="1" class="form-control" placeholder="KM"></div>' +
    '<div class="col-md-4"><label class="form-label small mb-1">Tempat Service</label><div class="input-group">' +
    '<input id="splaceName" type="text" class="form-control" placeholder="Pilih di Google Maps...">' +
    '<button type="button" class="btn btn-outline-primary" onclick="openMapPicker(\'add\')"><i class="bi bi-geo-alt"></i> Maps</button>' +
    "</div></div>" +
    '<div class="col-md-2 d-flex align-items-end"><button id="sadd" type="button" class="btn btn-primary w-100">Tambah</button></div>' +
    '<input id="splaceUrl" type="hidden"><input id="slat" type="hidden"><input id="slng" type="hidden">' +
    "</div>" +
    '<div class="table-responsive">' +
    '<table class="table table-hover table-bordered align-middle mb-0">' +
    '<thead class="table-light"><tr>' +
    '<th class="col-date">Tanggal Service</th>' +
    "<th>Catatan Service</th>" +
    "<th>Kilometer Oli Saat Ini</th>" +
    "<th>Kilometer Oli Waktu Ganti</th>" +
    "<th>Tempat Service</th>" +
    '<th class="col-service-action">Aksi</th>' +
    "</tr></thead><tbody>" + bodyHtml + "</tbody></table></div></div></div>";

  document.getElementById("stoday").addEventListener("click", function () {
    document.getElementById("sdate").value = todayIso();
  });

  document.getElementById("sadd").addEventListener("click", async function () {
    const service_note = document.getElementById("snote").value.trim();
    if (!service_note) return;
    const oil_km_current = document.getElementById("skmCurrent").value;
    const oil_km_next = document.getElementById("skmNext").value;
    const service_lat = document.getElementById("slat").value;
    const service_lng = document.getElementById("slng").value;

    await api(API.vehicles + "?action=services_add", {
      vehicle_id: Number(v.id),
      service_date: document.getElementById("sdate").value || todayIso(),
      service_note: service_note,
      oil_km_current: oil_km_current === "" ? null : Number(oil_km_current),
      oil_km_next: oil_km_next === "" ? null : Number(oil_km_next),
      service_place_name: document.getElementById("splaceName").value.trim(),
      service_place_url: document.getElementById("splaceUrl").value.trim(),
      service_lat: service_lat === "" ? null : Number(service_lat),
      service_lng: service_lng === "" ? null : Number(service_lng)
    });
    await loadServices();
  });
}

window.editService = function (id) {
  const row = serviceCache.find(function (item) { return Number(item.id) === Number(id); });
  if (!row) return;
  document.getElementById("editServiceId").value = Number(row.id);
  document.getElementById("editServiceDate").value = row.service_date || todayIso();
  document.getElementById("editServiceNote").value = row.service_note || "";
  document.getElementById("editOilKmCurrent").value = row.oil_km_current ?? "";
  document.getElementById("editOilKmNext").value = row.oil_km_next ?? "";
  document.getElementById("editServicePlaceName").value = row.service_place_name || "";
  document.getElementById("editServicePlaceUrl").value = row.service_place_url || "";
  document.getElementById("editServiceLat").value = row.service_lat ?? "";
  document.getElementById("editServiceLng").value = row.service_lng ?? "";
  const modal = getModalInstance("editServiceModal");
  if (modal) modal.show();
};

window.deleteService = function (id) {
  openConfirmDelete("Hapus riwayat service ini?", async function () {
    try {
      await api(API.vehicles + "?action=services_delete", { id: Number(id) });
      await loadServices();
    } catch (err) {
      state.error = err.message;
      render();
    }
  });
};

async function renderHomeCare(app) {
  const labels = {
    rayap: "Jadwal Semprot Rayap",
    wc: "Jadwal Sedot WC",
    ac: "Jadwal Cuci AC"
  };
  const rows = await api(API.homecare + "?action=list&category=" + encodeURIComponent(state.hcCat));
  homecareCache = Array.isArray(rows) ? rows : [];

  const bodyHtml = homecareCache.length
    ? homecareCache.map(function (r) {
        return (
          "<tr>" +
          '<td class="text-nowrap">' + esc(r.schedule_date || "-") + "</td>" +
          '<td class="text-nowrap">' + esc(r.next_schedule_date || "-") + "</td>" +
          "<td>" + esc(r.notes) + "</td>" +
          "<td>" + esc(r.vendor_contact || "-") + "</td>" +
          "<td>" + statusBadge(r.status) + "</td>" +
          '<td><div class="btn-group btn-group-sm">' +
          '<button type="button" class="btn btn-outline-primary" onclick="editHomecare(' + Number(r.id) + ')"><i class="bi bi-pencil"></i> Edit</button>' +
          '<button type="button" class="btn btn-outline-danger" onclick="delSimple(\'' + API.homecare + "', " + Number(r.id) + ')"><i class="bi bi-trash"></i></button>' +
          "</div></td>" +
          "</tr>"
        );
      }).join("")
    : '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada jadwal.</td></tr>';

  app.innerHTML =
    '<div class="d-flex justify-content-between align-items-center mb-3">' +
    '<h2 class="h4 mb-0 fw-semibold">Home Care - ' + esc(labels[state.hcCat]) + "</h2></div>" +
    errorHtml() +
    '<div class="card shadow-sm border-0 mb-3"><div class="card-body"><div class="row g-2">' +
    '<div class="col-md-3"><label class="form-label small mb-1">Jadwal Pelaksanaan</label><input type="date" id="hcdate" class="form-control"></div>' +
    '<div class="col-md-3"><label class="form-label small mb-1">Jadwal Pelaksanaan Selanjutnya</label><input type="date" id="hcnextdate" class="form-control"></div>' +
    '<div class="col-md-4"><label class="form-label small mb-1">Catatan</label><input id="hcnotes" type="text" class="form-control" placeholder="Vendor / unit / catatan..."></div>' +
    '<div class="col-md-2"><label class="form-label small mb-1">Status</label><select id="hcstatus" class="form-select"><option value="Terjadwal">Terjadwal</option><option value="Selesai">Selesai</option></select></div>' +
    '<div class="col-md-6"><label class="form-label small mb-1">Kontak Vendor</label><input id="hcvendor" type="text" class="form-control" placeholder="Nama / No. HP / WA vendor"></div>' +
    '<div class="col-md-6 d-flex align-items-end"><button id="hcadd" type="button" class="btn btn-primary w-100">Tambah</button></div>' +
    "</div></div></div>" +
    '<div class="card shadow-sm border-0"><div class="table-responsive">' +
    '<table class="table table-hover table-bordered align-middle mb-0">' +
    '<thead class="table-light"><tr>' +
    '<th class="col-date">Jadwal Pelaksanaan</th>' +
    '<th class="col-date">Jadwal Pelaksanaan Selanjutnya</th>' +
    "<th>Catatan</th>" +
    "<th>Kontak Vendor</th>" +
    '<th class="col-status">Status</th>' +
    '<th class="col-service-action">Aksi</th>' +
    "</tr></thead><tbody>" + bodyHtml + "</tbody></table></div></div>";

  document.getElementById("hcadd").addEventListener("click", async function () {
    const notes = document.getElementById("hcnotes").value.trim();
    if (!notes) return;
    try {
      await api(API.homecare + "?action=add&category=" + encodeURIComponent(state.hcCat), {
        schedule_date: document.getElementById("hcdate").value,
        next_schedule_date: document.getElementById("hcnextdate").value,
        notes: notes,
        vendor_contact: document.getElementById("hcvendor").value.trim(),
        status: document.getElementById("hcstatus").value
      });
      render();
    } catch (err) {
      state.error = err.message;
      render();
    }
  });
}

window.editHomecare = function (id) {
  const row = homecareCache.find(function (item) { return Number(item.id) === Number(id); });
  if (!row) return;
  document.getElementById("editHcId").value = Number(row.id);
  document.getElementById("editHcDate").value = row.schedule_date || "";
  document.getElementById("editHcNextDate").value = row.next_schedule_date || "";
  document.getElementById("editHcNotes").value = row.notes || "";
  document.getElementById("editHcVendor").value = row.vendor_contact || "";
  document.getElementById("editHcStatus").value = row.status || "Terjadwal";
  const modal = getModalInstance("editHomecareModal");
  if (modal) modal.show();
};

document.addEventListener("DOMContentLoaded", function () {
  const sidebar = document.getElementById("sidebarMenu") || document.querySelector("aside");
  if (sidebar) {
    sidebar.addEventListener("click", function (e) {
      if (e.target.closest(".nav-group-toggle")) return;
      const btn = e.target.closest("button[data-menu]");
      if (!btn) return;
      state.menu = btn.dataset.menu;
      state.selectedVehicleId = null;
      state.error = "";
      syncSidebarActive();
      render();
    });
  }

  const todayBtn = document.getElementById("editServiceTodayBtn");
  if (todayBtn) {
    todayBtn.addEventListener("click", function () {
      const dateEl = document.getElementById("editServiceDate");
      if (dateEl) dateEl.value = todayIso();
    });
  }

  const mapSearchBtn = document.getElementById("mapSearchBtn");
  if (mapSearchBtn) {
    mapSearchBtn.addEventListener("click", async function () {
      const input = document.getElementById("mapSearchInput");
      const q = input ? input.value.trim() : "";
      if (!q) return;
      const res = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q));
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setMapPickerPoint(data[0].lat, data[0].lon, data[0].display_name.split(",")[0]);
      }
    });
  }

  const applyMapBtn = document.getElementById("applyMapLocationBtn");
  if (applyMapBtn) {
    applyMapBtn.addEventListener("click", function () {
      const nameEl = document.getElementById("mapPickedName");
      const name = nameEl ? nameEl.value.trim() : "";
      const url = buildGoogleMapsUrl(mapPickedLat, mapPickedLng, name);
      const isEdit = mapPickerTarget === "edit";

      const targetName = document.getElementById(isEdit ? "editServicePlaceName" : "splaceName");
      const targetUrl = document.getElementById(isEdit ? "editServicePlaceUrl" : "splaceUrl");
      const targetLat = document.getElementById(isEdit ? "editServiceLat" : "slat");
      const targetLng = document.getElementById(isEdit ? "editServiceLng" : "slng");

      if (targetName) targetName.value = name || (mapPickedLat.toFixed(5) + ", " + mapPickedLng.toFixed(5));
      if (targetUrl) targetUrl.value = url;
      if (targetLat) targetLat.value = mapPickedLat;
      if (targetLng) targetLng.value = mapPickedLng;

      const modal = getModalInstance("mapsPickerModal");
      if (modal) modal.hide();
    });
  }

  const editVehicleForm = document.getElementById("editVehicleForm");
  if (editVehicleForm) {
    editVehicleForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const id = Number(document.getElementById("editVehicleId").value);
      const name = document.getElementById("editVehicleName").value.trim();
      const plate = document.getElementById("editVehiclePlate").value.trim();
      if (!id || !name || !plate) return;

      try {
        await api(API.vehicles + "?action=update", { id: id, name: name, plate_number: plate });
        const modal = getModalInstance("editVehicleModal");
        if (modal) modal.hide();
        render();
      } catch (err) {
        state.error = err.message;
        const modal = getModalInstance("editVehicleModal");
        if (modal) modal.hide();
        render();
      }
    });
  }

  const editServiceForm = document.getElementById("editServiceForm");
  if (editServiceForm) {
    editServiceForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const id = Number(document.getElementById("editServiceId").value);
      const service_note = document.getElementById("editServiceNote").value.trim();
      if (!id || !service_note) return;

      const oil_km_current = document.getElementById("editOilKmCurrent").value;
      const oil_km_next = document.getElementById("editOilKmNext").value;
      const service_lat = document.getElementById("editServiceLat").value;
      const service_lng = document.getElementById("editServiceLng").value;

      try {
        await api(API.vehicles + "?action=services_update", {
          id: id,
          service_date: document.getElementById("editServiceDate").value || todayIso(),
          service_note: service_note,
          oil_km_current: oil_km_current === "" ? null : Number(oil_km_current),
          oil_km_next: oil_km_next === "" ? null : Number(oil_km_next),
          service_place_name: document.getElementById("editServicePlaceName").value.trim(),
          service_place_url: document.getElementById("editServicePlaceUrl").value.trim(),
          service_lat: service_lat === "" ? null : Number(service_lat),
          service_lng: service_lng === "" ? null : Number(service_lng)
        });
        const modal = getModalInstance("editServiceModal");
        if (modal) modal.hide();
        await loadServices();
      } catch (err) {
        state.error = err.message;
        const modal = getModalInstance("editServiceModal");
        if (modal) modal.hide();
        render();
      }
    });
  }

  const editKuliahForm = document.getElementById("editKuliahForm");
  if (editKuliahForm) {
    editKuliahForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const id = Number(document.getElementById("editKuliahId").value);
      const content = document.getElementById("editKuliahTask").value.trim();
      if (!id || !content) return;

      try {
        await api(API.kuliah + "?action=update", {
          id: id,
          content: content,
          deadline_date: document.getElementById("editKuliahDeadline").value,
          course_name: document.getElementById("editKuliahCourse").value.trim(),
          upload_url: document.getElementById("editKuliahUrl").value.trim()
        });
        const modal = getModalInstance("editKuliahModal");
        if (modal) modal.hide();
        render();
      } catch (err) {
        state.error = err.message;
        const modal = getModalInstance("editKuliahModal");
        if (modal) modal.hide();
        render();
      }
    });
  }

  const editHomecareForm = document.getElementById("editHomecareForm");
  if (editHomecareForm) {
    editHomecareForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const id = Number(document.getElementById("editHcId").value);
      const notes = document.getElementById("editHcNotes").value.trim();
      if (!id || !notes) return;

      try {
        await api(API.homecare + "?action=update", {
          id: id,
          schedule_date: document.getElementById("editHcDate").value,
          next_schedule_date: document.getElementById("editHcNextDate").value,
          notes: notes,
          vendor_contact: document.getElementById("editHcVendor").value.trim(),
          status: document.getElementById("editHcStatus").value
        });
        const modal = getModalInstance("editHomecareModal");
        if (modal) modal.hide();
        render();
      } catch (err) {
        state.error = err.message;
        const modal = getModalInstance("editHomecareModal");
        if (modal) modal.hide();
        render();
      }
    });
  }

  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener("click", async function () {
      const action = pendingDeleteAction;
      pendingDeleteAction = null;
      const modal = getModalInstance("confirmDeleteModal");
      if (modal) modal.hide();
      if (typeof action === "function") {
        await action();
      }
    });
  }

  render();
});