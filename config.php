<?php
declare(strict_types=1);

$host = '127.0.0.1';
$db   = 'personal_dashboard';
$user = 'root';
$pass = '';

$pdo = new PDO(
  "mysql:host=$host;dbname=$db;charset=utf8mb4",
  $user,
  $pass,
  [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]
);

if (session_status() === PHP_SESSION_NONE) {
  $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/');
  $dir = dirname($script);
  if (preg_match('#/api$#', $dir)) {
    $dir = dirname($dir);
  }
  $cookiePath = ($dir === '' || $dir === '/' || $dir === '.') ? '/' : rtrim($dir, '/') . '/';

  session_set_cookie_params([
    'lifetime' => 0,
    'path'     => $cookiePath,
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
  ]);
  session_start();
}

function json_out($data, int $code = 200): never {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

function current_user(): ?array {
  return $_SESSION['user'] ?? null;
}

function app_base_url(): string {
  $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/index.php');
  $dir = dirname($script);
  $dir = preg_replace('#/api$#', '', $dir);
  $dir = rtrim((string)$dir, '/');
  return ($dir === '' || $dir === '.') ? '' : $dir;
}

function require_login(): void {
  if (!current_user()) {
    header('Location: ' . app_base_url() . '/login.php');
    exit;
  }
}

function has_role(array $roles): bool {
  $u = current_user();
  return $u !== null && in_array($u['role'] ?? '', $roles, true);
}

function can_access_user_management(): bool {
  return has_role(['superadmin', 'admin']);
}

function can_manage_target_role(string $actorRole, string $targetRole): bool {
  if ($actorRole === 'superadmin') {
    return in_array($targetRole, ['admin', 'user'], true);
  }
  if ($actorRole === 'admin') {
    return $targetRole === 'user';
  }
  return false;
}

function csrf_token(): string {
  if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
  }
  return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool {
  return is_string($token)
    && !empty($_SESSION['csrf_token'])
    && hash_equals($_SESSION['csrf_token'], $token);
}

function require_api_auth(): array {
  $u = current_user();
  if (!$u) {
    json_out(['error' => 'Unauthorized'], 401);
  }
  if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw ?: '[]', true);
    $csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? (is_array($input) ? ($input['csrf_token'] ?? null) : null);
    if (!verify_csrf($csrf)) {
      json_out(['error' => 'Invalid CSRF token'], 403);
    }
    $GLOBALS['API_INPUT'] = is_array($input) ? $input : [];
  } else {
    $GLOBALS['API_INPUT'] = [];
  }
  return $u;
}
