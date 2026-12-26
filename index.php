<?php
// Personal Dashboard - Bootstrap 5 Shell
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Personal Dashboard</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="bg-body-tertiary">
  <div class="d-flex flex-column flex-md-row min-vh-100">
    <aside class="sidebar bg-dark text-white p-3 flex-shrink-0">
      <div class="d-flex align-items-center gap-2 px-2 mb-3">
        <i class="bi bi-speedometer2 fs-5 text-info"></i>
        <h5 class="mb-0 fw-semibold">Personal Dashboard</h5>
      </div>
      <div class="nav nav-pills flex-column gap-1" id="sidebarMenu" role="tablist">
        <button type="button" class="nav-link text-start text-white-50 active" data-menu="todo">
          <i class="bi bi-check2-square me-2"></i>To Do List
        </button>

        <div class="nav-group mt-1">
          <button
            type="button"
            class="nav-link nav-group-toggle text-start text-white-50 d-flex align-items-center justify-content-between w-100"
            data-bs-toggle="collapse"
            data-bs-target="#collapseKendaraan"
            aria-expanded="false"
            aria-controls="collapseKendaraan"
          >
            <span><i class="bi bi-car-front me-2"></i>Kendaraan</span>
            <i class="bi bi-chevron-down nav-chevron small"></i>
          </button>
          <div class="collapse nav-submenu" id="collapseKendaraan">
            <div class="d-flex flex-column gap-1 pt-1 ps-3">
              <button type="button" class="nav-link text-start text-white-50" data-menu="kendaraan-motor">
                <i class="bi bi-bicycle me-2"></i>Motor
              </button>
              <button type="button" class="nav-link text-start text-white-50" data-menu="kendaraan-mobil">
                <i class="bi bi-car-front-fill me-2"></i>Mobil
              </button>
            </div>
          </div>
        </div>

        <button type="button" class="nav-link text-start text-white-50 mt-1" data-menu="perkuliahan">
          <i class="bi bi-journal-text me-2"></i>Perkuliahan
        </button>

        <div class="nav-group mt-1">
          <button
            type="button"
            class="nav-link nav-group-toggle text-start text-white-50 d-flex align-items-center justify-content-between w-100"
            data-bs-toggle="collapse"
            data-bs-target="#collapseHomecare"
            aria-expanded="false"
            aria-controls="collapseHomecare"
          >
            <span><i class="bi bi-house-gear me-2"></i>Home Care</span>
            <i class="bi bi-chevron-down nav-chevron small"></i>
          </button>
          <div class="collapse nav-submenu" id="collapseHomecare">
            <div class="d-flex flex-column gap-1 pt-1 ps-3">
              <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-rayap">
                <i class="bi bi-bug me-2"></i>Jadwal Semprot Rayap
              </button>
              <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-wc">
                <i class="bi bi-droplet-half me-2"></i>Jadwal Sedot WC
              </button>
              <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-ac">
                <i class="bi bi-snow me-2"></i>Jadwal Cuci AC
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>

    <main class="flex-grow-1 p-3 p-md-4">
      <div id="app"></div>
    </main>
  </div>

  <!-- Modal Edit Kendaraan -->
  <div class="modal fade" id="editVehicleModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editVehicleForm">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-pencil-square me-2"></i>Edit Kendaraan</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="editVehicleId">
          <div class="mb-3">
            <label for="editVehicleName" class="form-label">Nama Kendaraan</label>
            <input type="text" class="form-control" id="editVehicleName" required>
          </div>
          <div class="mb-0">
            <label for="editVehiclePlate" class="form-label">Plat Nomor</label>
            <input type="text" class="form-control text-uppercase" id="editVehiclePlate" required>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Edit Riwayat Service -->
  <div class="modal fade" id="editServiceModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <form class="modal-content" id="editServiceForm">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-wrench-adjustable me-2"></i>Edit Riwayat Service</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="editServiceId">
          <div class="row g-3">
            <div class="col-md-5">
              <label for="editServiceDate" class="form-label">Tanggal Service</label>
              <div class="input-group">
                <input type="date" class="form-control" id="editServiceDate" required>
                <button type="button" class="btn btn-outline-secondary" id="editServiceTodayBtn">Today</button>
              </div>
            </div>
            <div class="col-md-7">
              <label for="editServiceNote" class="form-label">Catatan Service</label>
              <input type="text" class="form-control" id="editServiceNote" required>
            </div>
            <div class="col-md-6">
              <label for="editOilKmCurrent" class="form-label">Kilometer Oli Saat Ini (KM)</label>
              <input type="number" class="form-control" id="editOilKmCurrent" min="0" step="1" placeholder="mis. 15200">
            </div>
            <div class="col-md-6">
              <label for="editOilKmNext" class="form-label">Kilometer Oli Waktu Ganti (KM)</label>
              <input type="number" class="form-control" id="editOilKmNext" min="0" step="1" placeholder="mis. 17700">
            </div>
            <div class="col-md-6">
              <label for="editServicePlaceName" class="form-label">Tempat Service</label>
              <div class="input-group">
                <input type="text" class="form-control" id="editServicePlaceName" placeholder="Nama bengkel / AHASS">
                <button type="button" class="btn btn-outline-primary" onclick="openMapPicker('edit')">
                  <i class="bi bi-geo-alt"></i> Maps
                </button>
              </div>
            </div>
            <div class="col-md-6">
              <label for="editServicePlaceUrl" class="form-label">Link Google Maps</label>
              <input type="url" class="form-control" id="editServicePlaceUrl" placeholder="https://www.google.com/maps/...">
            </div>
            <input type="hidden" id="editServiceLat">
            <input type="hidden" id="editServiceLng">
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Pilih Lokasi via Peta & Google Maps -->
  <div class="modal fade" id="mapsPickerModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-map me-2"></i>Pilih Tempat Service (Google Maps)</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body">
          <div class="input-group mb-2">
            <input type="text" class="form-control" id="mapSearchInput" placeholder="Cari bengkel / AHASS / alamat...">
            <button type="button" class="btn btn-outline-secondary" id="mapSearchBtn">Cari</button>
            <a class="btn btn-outline-success" id="openExternalGmapsBtn" href="https://www.google.com/maps" target="_blank" rel="noopener">
              <i class="bi bi-box-arrow-up-right"></i> Buka Google Maps
            </a>
          </div>
          <div id="serviceMapPicker" style="height: 320px; border-radius: 0.5rem;"></div>
          <div class="row g-2 mt-2">
            <div class="col-md-7">
              <input type="text" class="form-control form-control-sm" id="mapPickedName" placeholder="Nama tempat terpilih">
            </div>
            <div class="col-md-5">
              <input type="text" class="form-control form-control-sm" id="mapPickedCoords" readonly placeholder="Lat, Lng">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="button" class="btn btn-primary" id="applyMapLocationBtn">Gunakan Lokasi</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal Konfirmasi Hapus -->
  <div class="modal fade" id="confirmDeleteModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title text-danger"><i class="bi bi-exclamation-triangle me-2"></i>Konfirmasi Hapus</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body" id="confirmDeleteText">Yakin ingin menghapus data ini?</div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="button" class="btn btn-danger" id="confirmDeleteBtn">Hapus</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal Edit Tugas Kuliah -->
  <div class="modal fade" id="editKuliahModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editKuliahForm">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-journal-check me-2"></i>Edit Tugas Kuliah</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="editKuliahId">
          <div class="mb-3">
            <label for="editKuliahTask" class="form-label">Tugas Kuliah <span class="text-danger">*</span></label>
            <input type="text" class="form-control" id="editKuliahTask" required>
          </div>
          <div class="row g-2 mb-3">
            <div class="col-md-6">
              <label for="editKuliahDeadline" class="form-label">Dead Line</label>
              <input type="date" class="form-control" id="editKuliahDeadline">
            </div>
            <div class="col-md-6">
              <label for="editKuliahCourse" class="form-label">Mata Kuliah</label>
              <input type="text" class="form-control" id="editKuliahCourse">
            </div>
          </div>
          <div class="mb-0">
            <label for="editKuliahUrl" class="form-label">Link Upload</label>
            <input type="url" class="form-control" id="editKuliahUrl" placeholder="https://...">
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Edit Home Care -->
  <div class="modal fade" id="editHomecareModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editHomecareForm">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-house-gear me-2"></i>Edit Jadwal Home Care</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="editHcId">
          <div class="row g-2 mb-3">
            <div class="col-md-6">
              <label for="editHcDate" class="form-label">Jadwal Pelaksanaan</label>
              <input type="date" class="form-control" id="editHcDate">
            </div>
            <div class="col-md-6">
              <label for="editHcNextDate" class="form-label">Jadwal Pelaksanaan Selanjutnya</label>
              <input type="date" class="form-control" id="editHcNextDate">
            </div>
          </div>
          <div class="mb-3">
            <label for="editHcNotes" class="form-label">Catatan</label>
            <input type="text" class="form-control" id="editHcNotes" required>
          </div>
          <div class="row g-2">
            <div class="col-md-7">
              <label for="editHcVendor" class="form-label">Kontak Vendor</label>
              <input type="text" class="form-control" id="editHcVendor" placeholder="Nama / No. HP / WA">
            </div>
            <div class="col-md-5">
              <label for="editHcStatus" class="form-label">Status</label>
              <select id="editHcStatus" class="form-select">
                <option value="Terjadwal">Terjadwal</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" defer></script>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>
  <script src="assets/js/app.js" defer></script>
</body>
</html>