<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_login();
$currentUser = current_user();
$csrf = csrf_token();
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
  <div class="app-shell">
    <aside class="sidebar bg-dark text-white p-3 flex-shrink-0 d-flex flex-column">
      <div class="d-flex align-items-center justify-content-between mb-3">
        <div class="d-flex align-items-center gap-2 px-1">
          <i class="bi bi-speedometer2 fs-5 text-info"></i>
          <h5 class="mb-0 fw-semibold">Personal Dashboard</h5>
        </div>
        <button
          class="btn btn-outline-light btn-sm d-md-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mobileSidebarNav"
          aria-expanded="true"
          aria-controls="mobileSidebarNav"
          aria-label="Toggle navigasi"
        >
          <i class="bi bi-list"></i>
        </button>
      </div>

      <div class="collapse show d-md-flex flex-column flex-grow-1" id="mobileSidebarNav">
        <div class="nav nav-pills flex-column gap-1" id="sidebarMenu" role="tablist">
          <button type="button" class="nav-link text-start text-white-50 active" data-menu="todo">
            <i class="bi bi-check2-square me-2"></i>To Do List
          </button>

          <div class="nav-group mt-1">
            <button type="button" class="nav-link nav-group-toggle text-start text-white-50 d-flex align-items-center justify-content-between w-100" data-bs-toggle="collapse" data-bs-target="#collapseKendaraan" aria-expanded="false">
              <span><i class="bi bi-car-front me-2"></i>Kendaraan</span>
              <i class="bi bi-chevron-down nav-chevron small"></i>
            </button>
            <div class="collapse nav-submenu" id="collapseKendaraan">
              <div class="d-flex flex-column gap-1 pt-1 ps-3">
                <button type="button" class="nav-link text-start text-white-50" data-menu="kendaraan-motor"><i class="bi bi-bicycle me-2"></i>Motor</button>
                <button type="button" class="nav-link text-start text-white-50" data-menu="kendaraan-mobil"><i class="bi bi-car-front-fill me-2"></i>Mobil</button>
              </div>
            </div>
          </div>

          <button type="button" class="nav-link text-start text-white-50 mt-1" data-menu="perkuliahan">
            <i class="bi bi-journal-text me-2"></i>Perkuliahan
          </button>

          <div class="nav-group mt-1">
            <button type="button" class="nav-link nav-group-toggle text-start text-white-50 d-flex align-items-center justify-content-between w-100" data-bs-toggle="collapse" data-bs-target="#collapseHomecare" aria-expanded="false">
              <span><i class="bi bi-house-gear me-2"></i>Home Care</span>
              <i class="bi bi-chevron-down nav-chevron small"></i>
            </button>
            <div class="collapse nav-submenu" id="collapseHomecare">
              <div class="d-flex flex-column gap-1 pt-1 ps-3">
                <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-rayap"><i class="bi bi-bug me-2"></i>Jadwal Semprot Rayap</button>
                <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-wc"><i class="bi bi-droplet-half me-2"></i>Jadwal Sedot WC</button>
                <button type="button" class="nav-link text-start text-white-50" data-menu="homecare-ac"><i class="bi bi-snow me-2"></i>Jadwal Cuci AC</button>
              </div>
            </div>
          </div>
        </div>

        <?php if (can_access_user_management()): ?>
          <div class="nav nav-pills flex-column mt-3 pt-2 border-top border-secondary">
            <a href="users.php" class="nav-link text-start text-white-50"><i class="bi bi-people me-2"></i>User Management</a>
          </div>
        <?php endif; ?>

        <div class="mt-auto pt-3 border-top border-secondary">
          <div class="small text-white-50 px-2 mb-2 d-flex justify-content-between align-items-center gap-2">
            <span class="text-truncate"><?= htmlspecialchars((string)$currentUser['username']) ?></span>
            <span class="badge text-bg-secondary"><?= htmlspecialchars((string)$currentUser['role']) ?></span>
          </div>
          <a href="logout.php" class="btn btn-outline-light btn-sm w-100"><i class="bi bi-box-arrow-right me-1"></i>Logout</a>
        </div>
      </div>
    </aside>

    <main class="main-content p-3 p-md-4">
      <div id="app" class="content-fill"></div>
    </main>
  </div>

  <!-- Modals -->
  <div class="modal fade" id="editVehicleModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editVehicleForm">
        <div class="modal-header"><h5 class="modal-title">Edit Kendaraan</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
          <input type="hidden" id="editVehicleId">
          <div class="mb-3"><label class="form-label">Nama Kendaraan</label><input type="text" class="form-control" id="editVehicleName" required></div>
          <div class="mb-0"><label class="form-label">Plat Nomor</label><input type="text" class="form-control text-uppercase" id="editVehiclePlate" required></div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
      </form>
    </div>
  </div>

  <div class="modal fade" id="editServiceModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <form class="modal-content" id="editServiceForm">
        <div class="modal-header"><h5 class="modal-title">Edit Riwayat Service</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
          <input type="hidden" id="editServiceId">
          <div class="row g-3">
            <div class="col-md-5"><label class="form-label">Tanggal Service</label><div class="input-group"><input type="date" class="form-control" id="editServiceDate" required><button type="button" class="btn btn-outline-secondary" id="editServiceTodayBtn">Today</button></div></div>
            <div class="col-md-7"><label class="form-label">Catatan Service</label><input type="text" class="form-control" id="editServiceNote" required></div>
            <div class="col-md-6"><label class="form-label">KM Oli Saat Ini</label><input type="number" class="form-control" id="editOilKmCurrent" min="0"></div>
            <div class="col-md-6"><label class="form-label">KM Oli Waktu Ganti</label><input type="number" class="form-control" id="editOilKmNext" min="0"></div>
            <div class="col-md-6"><label class="form-label">Tempat Service</label><div class="input-group"><input type="text" class="form-control" id="editServicePlaceName"><button type="button" class="btn btn-outline-primary" onclick="openMapPicker('edit')"><i class="bi bi-geo-alt"></i> Maps</button></div></div>
            <div class="col-md-6"><label class="form-label">Link Google Maps</label><input type="url" class="form-control" id="editServicePlaceUrl"></div>
            <input type="hidden" id="editServiceLat"><input type="hidden" id="editServiceLng">
          </div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
      </form>
    </div>
  </div>

  <div class="modal fade" id="mapsPickerModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header"><h5 class="modal-title">Pilih Tempat Service</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
          <div class="input-group mb-2">
            <input type="text" class="form-control" id="mapSearchInput" placeholder="Cari bengkel / AHASS...">
            <button type="button" class="btn btn-outline-secondary" id="mapSearchBtn">Cari</button>
            <a class="btn btn-outline-success" id="openExternalGmapsBtn" href="https://www.google.com/maps" target="_blank" rel="noopener">Buka Google Maps</a>
          </div>
          <div id="serviceMapPicker" style="height: 320px; border-radius: 0.5rem;"></div>
          <div class="row g-2 mt-2">
            <div class="col-md-7"><input type="text" class="form-control form-control-sm" id="mapPickedName"></div>
            <div class="col-md-5"><input type="text" class="form-control form-control-sm" id="mapPickedCoords" readonly></div>
          </div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="button" class="btn btn-primary" id="applyMapLocationBtn">Gunakan Lokasi</button></div>
      </div>
    </div>
  </div>

  <div class="modal fade" id="confirmDeleteModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header"><h5 class="modal-title text-danger">Konfirmasi Hapus</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body" id="confirmDeleteText">Yakin ingin menghapus data ini?</div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="button" class="btn btn-danger" id="confirmDeleteBtn">Hapus</button></div>
      </div>
    </div>
  </div>

  <div class="modal fade" id="editKuliahModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editKuliahForm">
        <div class="modal-header"><h5 class="modal-title">Edit Tugas Kuliah</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
          <input type="hidden" id="editKuliahId">
          <div class="mb-3"><label class="form-label">Tugas Kuliah *</label><input type="text" class="form-control" id="editKuliahTask" required></div>
          <div class="row g-2 mb-3">
            <div class="col-md-6"><label class="form-label">Dead Line</label><input type="date" class="form-control" id="editKuliahDeadline"></div>
            <div class="col-md-6"><label class="form-label">Mata Kuliah</label><input type="text" class="form-control" id="editKuliahCourse"></div>
          </div>
          <div class="mb-0"><label class="form-label">Link Upload</label><input type="url" class="form-control" id="editKuliahUrl"></div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
      </form>
    </div>
  </div>

  <div class="modal fade" id="editHomecareModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content" id="editHomecareForm">
        <div class="modal-header"><h5 class="modal-title">Edit Jadwal Home Care</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
          <input type="hidden" id="editHcId">
          <div class="row g-2 mb-3">
            <div class="col-md-6"><label class="form-label">Jadwal Pelaksanaan</label><input type="date" class="form-control" id="editHcDate"></div>
            <div class="col-md-6"><label class="form-label">Jadwal Berikutnya</label><input type="date" class="form-control" id="editHcNextDate"></div>
          </div>
          <div class="mb-3"><label class="form-label">Catatan</label><input type="text" class="form-control" id="editHcNotes" required></div>
          <div class="row g-2">
            <div class="col-md-7"><label class="form-label">Kontak Vendor</label><input type="text" class="form-control" id="editHcVendor"></div>
            <div class="col-md-5"><label class="form-label">Status</label><select id="editHcStatus" class="form-select"><option value="Terjadwal">Terjadwal</option><option value="Selesai">Selesai</option></select></div>
          </div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
      </form>
    </div>
  </div>

  <script>
    window.CURRENT_USER = <?= json_encode($currentUser, JSON_UNESCAPED_UNICODE) ?>;
    window.CSRF_TOKEN = <?= json_encode($csrf) ?>;
  </script>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" defer></script>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>
  <script src="assets/js/app.js" defer></script>
</body>
</html>