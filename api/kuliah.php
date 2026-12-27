<?php
require_once __DIR__ . '/../config.php';
$user = require_api_auth();
$action = $_GET['action'] ?? '';
$input  = $GLOBALS['API_INPUT'] ?? [];
$isPriv = in_array($user['role'], ['superadmin', 'admin'], true);
$uid    = (int)$user['id'];

function normalize_url(string $url): ?string {
  $url = trim($url);
  if ($url === '') return null;
  if (!preg_match('#^https?://#i', $url)) {
    $url = 'https://' . $url;
  }
  return filter_var($url, FILTER_VALIDATE_URL) ? $url : null;
}

switch ($action) {
  case 'list':
    if ($isPriv) {
      $stmt = $pdo->query("SELECT * FROM kuliah_notes ORDER BY id DESC");
    } else {
      $stmt = $pdo->prepare("SELECT * FROM kuliah_notes WHERE created_by = ? ORDER BY id DESC");
      $stmt->execute([$uid]);
    }
    json_out($stmt->fetchAll());

  case 'add':
    $content = trim($input['content'] ?? '');
    if ($content === '') json_out(['error' => 'Tugas Kuliah wajib diisi'], 400);
    $deadline = trim($input['deadline_date'] ?? '');
    $deadline = preg_match('/^\d{4}-\d{2}-\d{2}$/', $deadline) ? $deadline : null;
    $course = trim($input['course_name'] ?? '');
    $course = $course !== '' ? $course : null;
    $uploadUrl = normalize_url($input['upload_url'] ?? '');

    $stmt = $pdo->prepare(
      "INSERT INTO kuliah_notes (created_by, content, deadline_date, course_name, upload_url)
       VALUES (?, ?, ?, ?, ?)"
    );
    $stmt->execute([$uid, $content, $deadline, $course, $uploadUrl]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'update':
    $id = (int)($input['id'] ?? 0);
    $content = trim($input['content'] ?? '');
    if ($id <= 0 || $content === '') json_out(['error' => 'ID dan Tugas Kuliah wajib diisi'], 400);
    $deadline = trim($input['deadline_date'] ?? '');
    $deadline = preg_match('/^\d{4}-\d{2}-\d{2}$/', $deadline) ? $deadline : null;
    $course = trim($input['course_name'] ?? '');
    $course = $course !== '' ? $course : null;
    $uploadUrl = normalize_url($input['upload_url'] ?? '');

    if ($isPriv) {
      $stmt = $pdo->prepare("UPDATE kuliah_notes SET content = ?, deadline_date = ?, course_name = ?, upload_url = ? WHERE id = ?");
      $stmt->execute([$content, $deadline, $course, $uploadUrl, $id]);
    } else {
      $stmt = $pdo->prepare("UPDATE kuliah_notes SET content = ?, deadline_date = ?, course_name = ?, upload_url = ? WHERE id = ? AND created_by = ?");
      $stmt->execute([$content, $deadline, $course, $uploadUrl, $id, $uid]);
    }
    json_out(['ok' => true]);

  case 'delete':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'ID tidak valid'], 400);
    if ($isPriv) {
      $pdo->prepare("DELETE FROM kuliah_notes WHERE id = ?")->execute([$id]);
    } else {
      $stmt = $pdo->prepare("DELETE FROM kuliah_notes WHERE id = ? AND created_by = ?");
      $stmt->execute([$id, $uid]);
    }
    json_out(['ok' => true]);

  default:
    json_out(['error' => 'Invalid action'], 400);
}
