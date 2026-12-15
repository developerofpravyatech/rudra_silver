<?php
// Direct PDO connection
$db = new PDO('mysql:host=127.0.0.1;port=3306;dbname=rudra_silver', 'root', '');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec("SET time_zone = '+05:30'");

 // List all tables
 $stmt = $db->query('SHOW TABLES');
 echo "=== DATABASE TABLES ===" . PHP_EOL;
 while ($row = $stmt->fetch()) {
     echo $row[0] . PHP_EOL;
 }

 
 // Describe each relevant table
 echo PHP_EOL . "=== TABLE STRUCTURES ===" . PHP_EOL;
 $tables = ['sale_register', 'purchase_register', 'daily_balance', 'daily_transactions', 'ledger', 'ledger_postings', 'invoice_master', 'invoice_items', 'customers'];
 foreach ($tables as $table) {
     echo PHP_EOL . "--- $table ---" . PHP_EOL;
     // Check if table exists
     $tablesList = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
     if (in_array($table, $tablesList)) {
         $cols = $db->query("DESCRIBE $table")->fetchAll(PDO::FETCH_ASSOC);
         foreach ($cols as $col) {
             echo "  " . $col['Field'] . " " . $col['Type'] . " " . ($col['Key'] ?? '') . " " . ($col['Extra'] ?? '') . PHP_EOL;
         }
     } else {
         echo "  TABLE NOT FOUND" . PHP_EOL;
     }
 }