<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_login();

if (!can_access_user_management()) {
  http_response_code(403);
  exit('Akses ditolak.');
}

$actor = current_user();
$allowedRoles = $actor['role'] === 'superadmin' ? ['admin', 'user'] : ['user'];
$message = '';
$error = '';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
  if (!verify_csrf($_POST['csrf_token'] ?? null)) {
    $error = 'Token CSRF tidak valid.';
  } else {
    $action = (string)($_POST['action'] ?? '');

    if ($action === 'create') {
      $username = trim((string)($_POST['username'] ?? ''));
      $fullName = trim((string)($_POST['full_name'] ?? ''));
      $password = (string)($_POST['password'] ?? '');
      $role     = (string)($_POST['role'] ?? 'user');

      if (!in_array($role, $allowedRoles, true)) {
        $error = 'Anda tidak berwenang membuat user dengan role tersebut.';
      } elseif ($username === '' || $fullName === '' || strlen($password) < 6) {
        $error = 'Lengkapi data dan password minimal 6 karakter.';
      } else {
        try {
          $stmt = $pdo->prepare(
            'INSERT INTO users (username, full_name, password_hash, role, is_active)
             VALUES (:u, :n, :h, :r, 1)'
          );
          $stmt->execute([
            ':u' => $username,
            ':n' => $fullName,
            ':h' => password_hash($password, PASSWORD_DEFAULT),
            ':r' => $role,
          ]);
          $message = 'User berhasil ditambahkan.';
        } catch (PDOException) {
          $error = 'Username sudah digunakan atau terjadi kesalahan.';
        }
      }
    } elseif ($action === 'update') {
      $id       = (int)($_POST['id'] ?? 0);
      $fullName = trim((string)($_POST['full_name'] ?? ''));
      $role     = (string)($_POST['role'] ?? 'user');
      $isActive = isset($_POST['is_active']) ? 1 : 0;
      $password = (string)($_POST['password'] ?? '');

      $stmt = $pdo->prepare('SELECT id, role FROM users WHERE id = :id LIMIT 1');
      $stmt->execute([':id' => $id]);
      $target = $stmt->fetch();

      if (!$target || !can_manage_target_role((string)$actor['role'], (string)$target['role']) || !in_array($role, $allowedRoles, true)) {
        $error = 'Anda tidak berwenang mengubah user ini.';
      } elseif ($fullName === '') {
        $error = 'Nama lengkap wajib diisi.';
      } elseif ($password !== '' && strlen($password) < 6) {
        $error = 'Password baru minimal 6 karakter.';
      } else {
        if ($password !== '') {
          $pdo->prepare(
            'UPDATE users SET full_name = :n, role = :r, is_active = :a, password_hash = :h WHERE id = :id'
          )->execute([
            ':n'  => $fullName,
            ':r'  => $role,
            ':a'  => $isActive,
            ':h'  => password_hash($password, PASSWORD_DEFAULT),
            ':id' => $id,
          ]);
        } else {
          $pdo->prepare(
            'UPDATE users SET full_name = :n, role = :r, is_active = :a WHERE id = :id'
          )->execute([
            ':n'  => $fullName,
            ':r'  => $role,
            ':a'  => $isActive,
            ':id' => $id,
          ]);
        }
        $message = 'Data user berhasil diperbarui.';
      }
    } elseif ($action === 'delete') {
      $id = (int)($_POST['id'] ?? 0);
      if ($id === (int)$actor['id']) {
        $error = 'Tidak dapat menghapus akun sendiri.';
      } else {
        $stmt = $pdo->prepare('SELECT id, role FROM users WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $target = $stmt->fetch();
        if (!$target || !can_manage_target_role((string)$actor['role'], (string)$target['role'])) {
          $error = 'Anda tidak berwenang menghapus user ini.';
        } else {
          $pdo->prepare('DELETE FROM users WHERE id = :id')->execute([':id' => $id]);
          $message = 'User berhasil dihapus.';
        }
      }
    }
  }
}

$sql = $actor['role'] === 'superadmin'
  ? "SELECT id, username, full_name, role, is_active, created_at FROM users WHERE role IN ('admin', 'user') ORDER BY id DESC"
  : "SELECT id, username, full_name, role, is_active, created_at FROM users WHERE role = 'user' ORDER BY id DESC";
$users = $pdo->query($sql)->fetchAll();
$csrf = csrf_token();
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>User Management - Personal Dashboard</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="bg-body-tertiary">
  <div class="app-shell">
    <aside class="sidebar bg-dark text-white p-3 flex-shrink-0">
      <div class="d-flex align-items-center gap-2 px-2 mb-3">
        <i class="bi bi-speedometer2 fs-5 text-info"></i>
        <h5 class="mb-0 fw-semibold">Personal Dashboard</h5>
      </div>
      <div class="nav nav-pills flex-column gap-1" id="sidebarMenu">
        <a href="users.php" class="nav-link text-start active">
          <i class="bi bi-people me-2"></i>User Management
        </a>
        <a href="index.php" class="btn btn-outline-light btn-sm mt-2 text-start">
          <i class="bi bi-arrow-left me-1"></i>Kembali
        </a>
      </div>
    </aside>

    <main class="main-content p-3 p-md-4"><div class="content-fill">
      <h2 class="h4 mb-3 fw-semibold">User Management</h2>
      <?php if ($message): ?>
        <div class="alert alert-success"><?= htmlspecialchars($message) ?></div>
      <?php endif; ?>
      <?php if ($error): ?>
        <div class="alert alert-danger"><?= htmlspecialchars($error) ?></div>
      <?php endif; ?>

      <div class="card shadow-sm border-0 mb-4">
        <div class="card-header bg-white fw-semibold">Tambah User Baru</div>
        <div class="card-body">
          <form method="post" class="row g-2 align-items-end">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf) ?>">
            <input type="hidden" name="action" value="create">
            <div class="col-md-3">
              <label class="form-label small mb-1">Username</label>
              <input type="text" name="username" class="form-control" required>
            </div>
            <div class="col-md-3">
              <label class="form-label small mb-1">Nama Lengkap</label>
              <input type="text" name="full_name" class="form-control" required>
            </div>
            <div class="col-md-3">
              <label class="form-label small mb-1">Password (min. 6)</label>
              <input type="password" name="password" class="form-control" minlength="6" required>
            </div>
            <div class="col-md-2">
              <label class="form-label small mb-1">Role</label>
              <select name="role" class="form-select">
                <?php foreach ($allowedRoles as $r): ?>
                  <option value="<?= htmlspecialchars($r) ?>"><?= htmlspecialchars($r) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="col-md-1 d-grid">
              <button type="submit" class="btn btn-primary"><i class="bi bi-plus-lg"></i></button>
            </div>
          </form>
        </div>
      </div>

      <div class="card shadow-sm border-0">
        <div class="card-header bg-white fw-semibold">Daftar Akun</div>
        <div class="table-responsive">
          <table class="table table-hover table-bordered align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Username</th>
                <th>Nama Lengkap</th>
                <th>Role</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($users as $u): ?>
                <tr>
                  <td><?= htmlspecialchars((string)$u['username']) ?></td>
                  <td><?= htmlspecialchars((string)$u['full_name']) ?></td>
                  <td><span class="badge text-bg-secondary"><?= htmlspecialchars((string)$u['role']) ?></span></td>
                  <td><span class="badge <?= (int)$u['is_active'] === 1 ? 'text-bg-success' : 'text-bg-danger' ?>"><?= (int)$u['is_active'] === 1 ? 'Aktif' : 'Nonaktif' ?></span></td>
                  <td class="text-nowrap">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary me-1"
                      data-bs-toggle="modal"
                      data-bs-target="#editUserModal"
                      data-id="<?= (int)$u['id'] ?>"
                      data-fullname="<?= htmlspecialchars((string)$u['full_name'], ENT_QUOTES) ?>"
                      data-role="<?= htmlspecialchars((string)$u['role'], ENT_QUOTES) ?>"
                      data-active="<?= (int)$u['is_active'] ?>"
                    >
                      <i class="bi bi-pencil"></i> Edit
                    </button>
                    <form method="post" class="d-inline" onsubmit="return confirm('Hapus user ini?');">
                      <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf) ?>">
                      <input type="hidden" name="action" value="delete">
                      <input type="hidden" name="id" value="<?= (int)$u['id'] ?>">
                      <button type="submit" class="btn btn-sm btn-outline-danger"><i class="bi bi-trash"></i> Hapus</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      </div>
    </div></main>
  </div>

  <div class="modal fade" id="editUserModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form method="post" class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Edit User</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf) ?>">
          <input type="hidden" name="action" value="update">
          <input type="hidden" name="id" id="editUserId">
          <div class="mb-3">
            <label class="form-label">Nama Lengkap</label>
            <input type="text" name="full_name" id="editUserFullName" class="form-control" required>
          </div>
          <div class="mb-3">
            <label class="form-label">Role</label>
            <select name="role" id="editUserRole" class="form-select">
              <?php foreach ($allowedRoles as $r): ?>
                <option value="<?= htmlspecialchars($r) ?>"><?= htmlspecialchars($r) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Password Baru (opsional, min. 6)</label>
            <input type="password" name="password" class="form-control" minlength="6">
          </div>
          <div class="form-check">
            <input type="checkbox" class="form-check-input" name="is_active" id="editUserActive" value="1">
            <label class="form-check-label" for="editUserActive">Aktif</label>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script>
    const editModal = document.getElementById('editUserModal');
    editModal.addEventListener('show.bs.modal', (e) => {
      const btn = e.relatedTarget;
      document.getElementById('editUserId').value = btn.dataset.id;
      document.getElementById('editUserFullName').value = btn.dataset.fullname;
      document.getElementById('editUserRole').value = btn.dataset.role;
      document.getElementById('editUserActive').checked = btn.dataset.active === '1';
    });
  </script>
</body>
</html>