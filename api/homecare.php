<?php
require_once __DIR__ . '/../config.php';

$action = $_GET['action'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$validCats = ['rayap', 'wc', 'ac'];

switch ($action) {
  case 'list':
    $cat = $_GET['category'] ?? 'rayap';
    if (!in_array($cat, $validCats, true)) $cat = 'rayap';
    $stmt = $pdo->prepare("SELECT * FROM home_care_schedules WHERE category = ? ORDER BY id DESC");
    $stmt->execute([$cat]);
    json_out($stmt->fetchAll());

  case 'add':
    $cat = $_GET['category'] ?? ($input['category'] ?? 'rayap');
    if (!in_array($cat, $validCats, true)) json_out(['error' => 'Kategori tidak valid'], 400);

    $date = trim($input['schedule_date'] ?? '');
    $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? $date : null;

    $nextDate = trim($input['next_schedule_date'] ?? '');
    $nextDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $nextDate) ? $nextDate : null;

    $notes = trim($input['notes'] ?? '');
    if ($notes === '') json_out(['error' => 'Catatan wajib diisi'], 400);

    $vendor = trim($input['vendor_contact'] ?? '');
    $vendor = $vendor !== '' ? $vendor : null;

    $status = ($input['status'] ?? 'Terjadwal') === 'Selesai' ? 'Selesai' : 'Terjadwal';

    $stmt = $pdo->prepare(
      "INSERT INTO home_care_schedules
        (category, schedule_date, next_schedule_date, notes, vendor_contact, status)
       VALUES (?, ?, ?, ?, ?, ?)"
    );
    $stmt->execute([$cat, $date, $nextDate, $notes, $vendor, $status]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'update':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'ID tidak valid'], 400);

    $date = trim($input['schedule_date'] ?? '');
    $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? $date : null;

    $nextDate = trim($input['next_schedule_date'] ?? '');
    $nextDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $nextDate) ? $nextDate : null;

    $notes = trim($input['notes'] ?? '');
    if ($notes === '') json_out(['error' => 'Catatan wajib diisi'], 400);

    $vendor = trim($input['vendor_contact'] ?? '');
    $vendor = $vendor !== '' ? $vendor : null;

    $status = ($input['status'] ?? 'Terjadwal') === 'Selesai' ? 'Selesai' : 'Terjadwal';

    $stmt = $pdo->prepare(
      "UPDATE home_care_schedules
          SET schedule_date = ?, next_schedule_date = ?, notes = ?, vendor_contact = ?, status = ?
        WHERE id = ?"
    );
    $stmt->execute([$date, $nextDate, $notes, $vendor, $status, $id]);
    json_out(['ok' => true]);

  case 'delete':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'ID tidak valid'], 400);
    $stmt = $pdo->prepare("DELETE FROM home_care_schedules WHERE id = ?");
    $stmt->execute([$id]);
    json_out(['ok' => true]);

  default:
    json_out(['error' => 'Invalid action'], 400);
}