<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$stmt = $pdo->prepare(
  "INSERT INTO users (username, full_name, password_hash, role, is_active)
   VALUES (:u, :n, :h, 'superadmin', 1)
   ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'superadmin', is_active = 1"
);
$stmt->execute([
  ':u' => 'superadmin',
  ':n' => 'Super Administrator',
  ':h' => password_hash('P@ssw0rd', PASSWORD_DEFAULT),
]);
echo "Superadmin siap.\n";
