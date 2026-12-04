<?php
namespace Controllers;

use Config\Database;
use PDO;
use Exception;

class InvoiceHistoryController {
    public static function list(): void {
        $db = Database::getConnection();

        $invoiceType = strtoupper(trim((string)($_GET['invoice_type'] ?? '')));
        $paymentStatus = strtoupper(trim((string)($_GET['payment_status'] ?? '')));
        $search = trim((string)($_GET['search'] ?? ''));
        $fromDate = !empty($_GET['from_date']) ? $_GET['from_date'] : null;
        $toDate = !empty($_GET['to_date']) ? $_GET['to_date'] : null;
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = max(1, min(200, (int)($_GET['limit'] ?? 50)));
        $offset = ($page - 1) * $limit;

        $conditions = [];
        $params = [];

        if ($invoiceType !== '' && in_array($invoiceType, ['SALE', 'PURCHASE'], true)) {
            $conditions[] = 'lm.invoice_type = ?';
            $params[] = $invoiceType;
        }

        if ($paymentStatus !== '' && in_array($paymentStatus, ['UNPAID', 'PARTIAL', 'PAID'], true)) {
            $conditions[] = 'lm.payment_status = ?';
            $params[] = $paymentStatus;
        }

        if (!empty($search)) {
            $searchLike = '%' . $search . '%';
            $conditions[] = '(lm.invoice_no LIKE ? OR a.name LIKE ? OR a.mobile LIKE ? OR lm.narration LIKE ? OR (SELECT sr.party_name FROM sale_register sr WHERE sr.voucher_no = lm.invoice_no LIMIT 1) LIKE ? OR (SELECT pr.party_name FROM purchase_register pr WHERE pr.voucher_no = lm.invoice_no LIMIT 1) LIKE ?)';
            for ($i = 0; $i < 6; $i++) {
                $params[] = $searchLike;
            }
        }

        if ($fromDate) {
            $conditions[] = 'lm.invoice_date >= ?';
            $params[] = $fromDate;
        }

        if ($toDate) {
            $conditions[] = 'lm.invoice_date <= ?';
            $params[] = $toDate;
        }

        $whereStr = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';

        $countSql = "SELECT COUNT(*) FROM invoice_master lm LEFT JOIN accounts a ON a.id = lm.party_id $whereStr";
        $countStmt = $db->prepare($countSql);
        foreach ($params as $i => $v) {
            $countStmt->bindValue($i + 1, $v);
        }
        $countStmt->execute();
        $total = (int)$countStmt->fetchColumn();

        $sql = "
            SELECT lm.*,
                   COALESCE(a.name,
                     (SELECT sr.party_name FROM sale_register sr WHERE sr.voucher_no = lm.invoice_no LIMIT 1),
                     (SELECT pr.party_name FROM purchase_register pr WHERE pr.voucher_no = lm.invoice_no LIMIT 1)
                   ) AS party_name,
                   a.mobile AS party_mobile,
                   (SELECT COUNT(*) FROM invoice_items vi WHERE vi.invoice_id = lm.id) AS items_count
            FROM invoice_master lm
            LEFT JOIN accounts a ON a.id = lm.party_id
            $whereStr
            ORDER BY lm.invoice_date DESC, lm.id DESC
            LIMIT ? OFFSET ?
        ";

        $stmt = $db->prepare($sql);
        $bindIndex = 1;
        foreach ($params as $v) {
            $stmt->bindValue($bindIndex++, $v);
        }
        $stmt->bindValue($bindIndex++, $limit, PDO::PARAM_INT);
        $stmt->bindValue($bindIndex++, $offset, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $items = [];
        foreach ($rows as $row) {
            $partyName = trim((string)($row['party_name'] ?? ''));
            $partyMobile = trim((string)($row['party_mobile'] ?? ''));
            $subtotal = (float)($row['subtotal'] ?? 0);
            $discount = (float)($row['discount'] ?? 0);
            $taxAmount = (float)($row['tax_amount'] ?? 0);
            $grandTotal = (float)($row['grand_total'] ?? 0);
            $paidAmount = (float)($row['paid_amount'] ?? 0);
            $outstandingAmount = (float)($row['outstanding_amount'] ?? 0);
            $paymentStatus = strtoupper((string)($row['payment_status'] ?? 'UNPAID'));

            $items[] = [
                'id' => (int)$row['id'],
                'invoice_no' => trim((string)($row['invoice_no'] ?? '')),
                'invoice_type' => $row['invoice_type'] ?? '',
                'invoice_date' => $row['invoice_date'] ?? date('Y-m-d'),
                'party_name' => $partyName !== '' ? $partyName : 'Walk-in Customer',
                'party_mobile' => $partyMobile,
                'account_name' => $partyName !== '' ? $partyName : 'Walk-in Customer',
                'account_mobile' => $partyMobile,
                'subtotal' => round($subtotal, 2),
                'discount' => round($discount, 2),
                'discount_amount' => round($discount, 2),
                'tax_amount' => round($taxAmount, 2),
                'grand_total' => round($grandTotal, 2),
                'gross_amount' => round($subtotal, 2),
                'net_amount' => round($grandTotal, 2),
                'paid_amount' => round($paidAmount, 2),
                'outstanding_amount' => round($outstandingAmount, 2),
                'payment_status' => $paymentStatus,
                'narration' => trim((string)($row['narration'] ?? '')),
                'items_count' => (int)($row['items_count'] ?? 0),
                'series' => '',
                'voucher_no' => trim((string)($row['invoice_no'] ?? '')),
                'voucher_date' => $row['invoice_date'] ?? date('Y-m-d'),
                'voucher_type' => $row['invoice_type'] ?? '',
                'payment_mode' => '-',
            ];
        }

        $totalPages = max(1, (int)ceil($total / $limit));

        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => true,
            'items' => $items,
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'totalPages' => $totalPages,
        ]);
    }

    public static function getById(int $id): void {
        $db = Database::getConnection();
        $id = (int)$id;

        $stmt = $db->prepare("
            SELECT lm.*,
                   COALESCE(a.name,
                     (SELECT sr.party_name FROM sale_register sr WHERE sr.voucher_no = lm.invoice_no LIMIT 1),
                     (SELECT pr.party_name FROM purchase_register pr WHERE pr.voucher_no = lm.invoice_no LIMIT 1)
                   ) AS party_name,
                   a.mobile AS party_mobile
            FROM invoice_master lm
            LEFT JOIN accounts a ON a.id = lm.party_id
            WHERE lm.id = :id
        ");
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$row) {
            http_response_code(404);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'message' => 'Invoice not found']);
            return;
        }

        $stmtItems = $db->prepare("SELECT * FROM invoice_items WHERE invoice_id = :id ORDER BY id ASC");
        $stmtItems->execute(['id' => $id]);
        $invItems = $stmtItems->fetchAll(PDO::FETCH_ASSOC);

        $partyName = trim((string)($row['party_name'] ?? ''));
        $row['party_name'] = $partyName !== '' ? $partyName : 'Walk-in Customer';
        $row['party_mobile'] = trim((string)($row['party_mobile'] ?? ''));
        $row['account_name'] = $row['party_name'];
        $row['account_mobile'] = $row['party_mobile'];
        $row['voucher_no'] = $row['invoice_no'];
        $row['voucher_date'] = $row['invoice_date'];
        $row['voucher_type'] = $row['invoice_type'];
        $row['items'] = $invItems;

        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => true, 'data' => $row, 'items' => $invItems]);
    }

    public static function delete(int $id): void {
        $db = Database::getConnection();
        $id = (int)$id;

        try {
            $db->beginTransaction();

            $checkStmt = $db->prepare("SELECT id FROM invoice_master WHERE id = :id");
            $checkStmt->execute(['id' => $id]);
            if (!$checkStmt->fetchColumn()) {
                $db->rollBack();
                http_response_code(404);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(['success' => false, 'message' => 'Invoice not found']);
                return;
            }

            $delItems = $db->prepare("DELETE FROM invoice_items WHERE invoice_id = :id");
            $delItems->execute(['id' => $id]);

            $delMaster = $db->prepare("DELETE FROM invoice_master WHERE id = :id");
            $delMaster->execute(['id' => $id]);

            $db->commit();

            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => true, 'message' => 'Invoice deleted successfully.']);
        } catch (\Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}
