<?php
// Example: API_KEY=... php php-render.php (requires cURL)
$key = getenv('API_KEY');
if (!$key) { throw new RuntimeException('API_KEY is required'); }
$body = json_encode(['template_id' => 'invoice-modern', 'data' => ['invoice_number' => 'INV-123']], JSON_THROW_ON_ERROR);
$ch = curl_init('https://renderstamp.com/v1/render');
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body,
  CURLOPT_HTTPHEADER => ['Authorization: Bearer '.$key, 'Content-Type: application/json'],
  CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_FOLLOWLOCATION => false]);
$response = curl_exec($ch);
if ($response === false) { throw new RuntimeException(curl_error($ch)); }
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
echo "HTTP $status: $response\n";
