<?php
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

function json_out($data, int $code = 200): void {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data);
  exit;
}