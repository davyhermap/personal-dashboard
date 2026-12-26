<?php
require_once __DIR__ . '/../config.php';

$action = $_GET['action'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

function normalize_service_payload(array $input): array {
  $date = trim($input['service_date'] ?? '');
  if ($date === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
  }

  $note = trim($input['service_note'] ?? '');

  $kmCurrent = ($input['oil_km_current'] ?? '') === '' ? null : max(0, (int)$input['oil_km_current']);
  $kmNext    = ($input['oil_km_next'] ?? '') === '' ? null : max(0, (int)$input['oil_km_next']);

  $placeName = trim($input['service_place_name'] ?? '');
  $placeUrl  = trim($input['service_place_url'] ?? '');
  if ($placeUrl !== '' && !preg_match('#^https?://#i', $placeUrl)) {
    $placeUrl = '';
  }

  $lat = ($input['service_lat'] ?? '') === '' ? null : (float)$input['service_lat'];
  $lng = ($input['service_lng'] ?? '') === '' ? null : (float)$input['service_lng'];

  return [$date, $note, $kmCurrent, $kmNext, $placeName !== '' ? $placeName : null, $placeUrl !== '' ? $placeUrl : null, $lat, $lng];
}

switch ($action) {
  case 'list':
    $type = $_GET['type'] ?? 'motor';
    if (!in_array($type, ['motor', 'mobil'], true)) $type = 'motor';
    $stmt = $pdo->prepare("SELECT * FROM vehicles WHERE type = ? ORDER BY id DESC");
    $stmt->execute([$type]);
    json_out($stmt->fetchAll());

  case 'add':
    $type  = ($input['type'] ?? 'motor') === 'mobil' ? 'mobil' : 'motor';
    $name  = trim($input['name'] ?? '');
    $plate = strtoupper(trim($input['plate_number'] ?? ''));
    if ($name === '' || $plate === '') json_out(['error' => 'Name and plate are required'], 400);
    $stmt = $pdo->prepare("INSERT INTO vehicles (type, name, plate_number) VALUES (?, ?, ?)");
    $stmt->execute([$type, $name, $plate]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'update':
    $id    = (int)($input['id'] ?? 0);
    $name  = trim($input['name'] ?? '');
    $plate = strtoupper(trim($input['plate_number'] ?? ''));
    if ($id <= 0 || $name === '' || $plate === '') {
      json_out(['error' => 'ID, name, and plate are required'], 400);
    }
    $stmt = $pdo->prepare("UPDATE vehicles SET name = ?, plate_number = ? WHERE id = ?");
    $stmt->execute([$name, $plate, $id]);
    json_out(['ok' => true]);

  case 'delete':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'Valid ID is required'], 400);
    $stmt = $pdo->prepare("DELETE FROM vehicles WHERE id = ?");
    $stmt->execute([$id]);
    json_out(['ok' => true]);

  case 'services_list':
    $vid = (int)($_GET['vehicle_id'] ?? 0);
    $stmt = $pdo->prepare("SELECT * FROM vehicle_services WHERE vehicle_id = ? ORDER BY COALESCE(service_date, DATE(created_at)) DESC, id DESC");
    $stmt->execute([$vid]);
    json_out($stmt->fetchAll());

  case 'services_add':
    $vid = (int)($input['vehicle_id'] ?? 0);
    [$date, $note, $kmCurrent, $kmNext, $placeName, $placeUrl, $lat, $lng] = normalize_service_payload($input);
    if ($vid <= 0 || $note === '') json_out(['error' => 'Vehicle ID and service note are required'], 400);
    $stmt = $pdo->prepare(
      "INSERT INTO vehicle_services
        (vehicle_id, service_date, service_note, oil_km_current, oil_km_next, service_place_name, service_place_url, service_lat, service_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->execute([$vid, $date, $note, $kmCurrent, $kmNext, $placeName, $placeUrl, $lat, $lng]);
    json_out(['id' => $pdo->lastInsertId()], 201);

  case 'services_update':
    $id = (int)($input['id'] ?? 0);
    [$date, $note, $kmCurrent, $kmNext, $placeName, $placeUrl, $lat, $lng] = normalize_service_payload($input);
    if ($id <= 0 || $note === '') json_out(['error' => 'ID and service note are required'], 400);
    $stmt = $pdo->prepare(
      "UPDATE vehicle_services
          SET service_date = ?,
              service_note = ?,
              oil_km_current = ?,
              oil_km_next = ?,
              service_place_name = ?,
              service_place_url = ?,
              service_lat = ?,
              service_lng = ?
        WHERE id = ?"
    );
    $stmt->execute([$date, $note, $kmCurrent, $kmNext, $placeName, $placeUrl, $lat, $lng, $id]);
    json_out(['ok' => true]);

  case 'services_delete':
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) json_out(['error' => 'Valid ID is required'], 400);
    $stmt = $pdo->prepare("DELETE FROM vehicle_services WHERE id = ?");
    $stmt->execute([$id]);
    json_out(['ok' => true]);

  default:
    json_out(['error' => 'Invalid action'], 400);
}