<?php
require_once __DIR__ . '/../config.php';

$action = $_GET['action'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

switch ($action) {
  case 'list':
    json_out($pdo->query("SELECT * FROM todos ORDER BY id DESC")->fetchAll());

  case 'add':
    $content = trim($input['content'] ?? '');
    if ($content === '') json_out(['error' => 'Content is required'], 400);
    $stmt = $pdo->prepare("INSERT INTO todos (content) VALUES (?)");
    $stmt->execute([$content]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'delete':
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM todos WHERE id = ?");
    $stmt->execute([$id]);
    json_out(['ok' => true]);

  default:
    json_out(['error' => 'Invalid action'], 400);
}