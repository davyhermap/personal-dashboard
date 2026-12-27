<?php
require_once __DIR__ . '/../config.php';
$user = require_api_auth();
$action = $_GET['action'] ?? '';
$input  = $GLOBALS['API_INPUT'] ?? [];
$isPriv = in_array($user['role'], ['superadmin', 'admin'], true);
$uid    = (int)$user['id'];

switch ($action) {
  case 'list':
    if ($isPriv) {
      json_out($pdo->query("SELECT * FROM todos ORDER BY id DESC")->fetchAll());
    }
    $stmt = $pdo->prepare("SELECT * FROM todos WHERE created_by = ? ORDER BY id DESC");
    $stmt->execute([$uid]);
    json_out($stmt->fetchAll());

  case 'add':
    $content = trim($input['content'] ?? '');
    if ($content === '') json_out(['error' => 'Content is required'], 400);
    $stmt = $pdo->prepare("INSERT INTO todos (created_by, content) VALUES (?, ?)");
    $stmt->execute([$uid, $content]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'delete':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'Valid ID is required'], 400);
    if ($isPriv) {
      $pdo->prepare("DELETE FROM todos WHERE id = ?")->execute([$id]);
    } else {
      $stmt = $pdo->prepare("DELETE FROM todos WHERE id = ? AND created_by = ?");
      $stmt->execute([$id, $uid]);
    }
    json_out(['ok' => true]);

  default:
    json_out(['error' => 'Invalid action'], 400);
}
