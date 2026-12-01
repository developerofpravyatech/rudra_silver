<?php
$db = new PDO('mysql:host=127.0.0.1;port=3306;dbname=rudra_silver', 'root', '');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

echo "=== ledgers ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE ledgers');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== ledger_postings ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE ledger_postings');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== daily_balance ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE daily_balance');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== daily_transactions ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE daily_transactions');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== invoice_master ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE invoice_master');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== invoice_items ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE invoice_items');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}

echo PHP_EOL . "=== sale_register ===" . PHP_EOL;
$stmt = $db->query('DESCRIBE sale_register');
while ($row = $stmt->fetch()) {
    echo '  ' . $row['Field'] . ' ' . $row['Type'] . ' ' . ($row['Key'] ?? '') . ' ' . ($row['Extra'] ?? '') . PHP_EOL;
}