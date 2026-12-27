<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

if (!empty($_SESSION['user'])) {
  header('Location: index.php');
  exit;
}

$error = '';
$loggedOut = isset($_GET['logged_out']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
  if (!verify_csrf($_POST['csrf_token'] ?? null)) {
    $error = 'Token CSRF tidak valid. Muat ulang halaman dan coba lagi.';
  } else {
    $username = trim((string)($_POST['username'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    if ($username === '' || $password === '') {
      $error = 'Username dan password wajib diisi.';
    } else {
      $stmt = $pdo->prepare(
        'SELECT id, username, full_name, password_hash, role, is_active
         FROM users
         WHERE username = :username
         LIMIT 1'
      );
      $stmt->execute([':username' => $username]);
      $user = $stmt->fetch();

      if (!$user || (int)$user['is_active'] !== 1 || !password_verify($password, (string)$user['password_hash'])) {
        $error = 'Username atau password salah, atau akun tidak aktif.';
      } else {
        session_regenerate_id(true);
        $_SESSION['user'] = [
          'id'        => (int)$user['id'],
          'username'  => (string)$user['username'],
          'full_name' => (string)$user['full_name'],
          'role'      => (string)$user['role'],
        ];
        header('Location: index.php');
        exit;
      }
    }
  }
}

$csrf = csrf_token();
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Login - Personal Dashboard</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
  <div class="login-page-wrap">
    <section class="login-panel-left">
      <div>
        <div class="d-flex align-items-center gap-2 mb-4">
          <i class="bi bi-speedometer2 fs-3 text-info"></i>
          <h1 class="h4 mb-0 fw-bold">Personal Dashboard</h1>
        </div>
        <h2 class="display-6 fw-semibold mb-3">Kelola Aktivitas, Kendaraan, Kuliah, dan Home Care dalam Satu Ruang Kerja.</h2>
        <p class="lead text-white-50 ui-justify mb-0">
          Antarmuka terintegrasi yang dirancang agar seluruh layar terisi penuh, rapi, dan responsif di desktop, tablet, maupun ponsel dengan kontrol akses berbasis peran.
        </p>
      </div>
      <div class="row g-3 mt-4">
        <div class="col-sm-6">
          <div class="p-3 rounded-3 bg-white bg-opacity-10 h-100">
            <div class="fw-semibold mb-1"><i class="bi bi-check2-square me-2 text-info"></i>To Do & Perkuliahan</div>
            <div class="small text-white-50 ui-justify">Pantau tenggat tugas, mata kuliah, dan tautan unggahan secara terstruktur.</div>
          </div>
        </div>
        <div class="col-sm-6">
          <div class="p-3 rounded-3 bg-white bg-opacity-10 h-100">
            <div class="fw-semibold mb-1"><i class="bi bi-car-front me-2 text-info"></i>Kendaraan & Home Care</div>
            <div class="small text-white-50 ui-justify">Catat riwayat servis, odometer oli, lokasi bengkel, serta jadwal perawatan rumah.</div>
          </div>
        </div>
      </div>
    </section>

    <section class="login-panel-right">
      <div class="card border-0 shadow-sm w-100" style="max-width: 480px;">
        <div class="card-body p-4 p-md-5">
          <div class="mb-4">
            <h2 class="h4 fw-bold mb-1">Masuk ke Akun</h2>
            <p class="text-muted small mb-0 ui-justify">Silakan masukkan kredensial Anda untuk mengakses dashboard.</p>
          </div>

          <?php if ($loggedOut): ?>
            <div class="alert alert-info py-2 small">Anda telah keluar dari sesi.</div>
          <?php endif; ?>

          <?php if ($error !== ''): ?>
            <div class="alert alert-danger py-2 small"><?= htmlspecialchars($error) ?></div>
          <?php endif; ?>

          <form method="post" novalidate>
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf) ?>">
            <div class="mb-3">
              <label for="username" class="form-label">Username</label>
              <input type="text" id="username" name="username" class="form-control form-control-lg" required autofocus>
            </div>
            <div class="mb-4">
              <label for="password" class="form-label">Password</label>
              <input type="password" id="password" name="password" class="form-control form-control-lg" required>
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-100">
              <i class="bi bi-box-arrow-in-right me-2"></i>Masuk
            </button>
          </form>
        </div>
      </div>
    </section>
  </div>
</body>
</html>