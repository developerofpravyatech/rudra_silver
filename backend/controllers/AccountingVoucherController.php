<?php
namespace Controllers;

use Config\Database;
use Services\AccountingEngine;
use Services\CalculationService;
use Services\PartyLedgerSync;
use Services\VoucherAllocationService;
use PDO;

class AccountingVoucherController {

    private static function usesJwerpSchema(PDO $db): bool {
        static $cached = null;
        if ($cached === null) {
            $cols = $db->query('SHOW COLUMNS FROM vouchers')->fetchAll(PDO::FETCH_COLUMN);
            $cached = in_array('voucher_number', $cols, true) && !in_array('deleted_at', $cols, true);
        }
        return $cached;
    }

    private static function toDbVoucherType(string $type, PDO $db): string {
        $t = strtoupper(trim($type));
        if ($t === 'SALE' && self::usesJwerpSchema($db)) return 'SALES';
        return $t;
    }

    private static function toUiVoucherType(string $type): string {
        $t = strtoupper(trim($type));
        return $t === 'SALES' ? 'SALE' : $t;
    }

    private static function defaultSeriesForType(string $voucherType): string {
        return match (strtoupper($voucherType)) {
            'SALE', 'SALES' => 'SAL',
            'PURCHASE'      => 'PURCHASE M',
            'RECEIPT'       => 'REC',
            'PAYMENT'       => 'PAY',
            'CONTRA'        => 'CON',
            'JOURNAL'       => 'JNL',
            default         => substr(strtoupper($voucherType), 0, 3) ?: 'VCH',
        };
    }

    /**
     * List all accounting vouchers (SALE/SALES, RECEIPT, PAYMENT, CONTRA, JOURNAL, PURCHASE).
     */
    public static function list(): void {
        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $where = ["v.voucher_type IN ('SALES','RECEIPT','PAYMENT','CONTRA','JOURNAL','PURCHASE')"];
            $params = [];

            if (!empty($_GET['voucher_type'])) {
                $where[] = 'v.voucher_type = :vtype';
                $params['vtype'] = self::toDbVoucherType((string)$_GET['voucher_type'], $db);
            }
            if (!empty($_GET['from'])) {
                $where[] = 'v.voucher_date >= :from';
                $params['from'] = $_GET['from'];
            }
            if (!empty($_GET['to'])) {
                $where[] = 'v.voucher_date <= :to';
                $params['to'] = $_GET['to'];
            }
            if (!empty($_GET['search'])) {
                $where[] = "(v.narration LIKE :search1 OR v.voucher_number LIKE :search2 OR v.reference_no LIKE :search3 OR EXISTS (SELECT 1 FROM voucher_entries ve2 JOIN ledgers l2 ON l2.id = ve2.ledger_id WHERE ve2.voucher_id = v.id AND l2.name LIKE :search4))";
                $q = '%' . $_GET['search'] . '%';
                $params['search1'] = $q;
                $params['search2'] = $q;
                $params['search3'] = $q;
                $params['search4'] = $q;
            }

            $page = max(1, (int)($_GET['page'] ?? 1));
            $limit = max(1, min(100, (int)($_GET['limit'] ?? 20)));
            $offset = ($page - 1) * $limit;
            $whereStr = implode(' AND ', $where);

            $countStmt = $db->prepare("SELECT COUNT(*) FROM vouchers v WHERE $whereStr");
            $countStmt->execute($params);
            $total = (int)$countStmt->fetchColumn();

            $stmt = $db->prepare("
                SELECT v.*,
                       v.voucher_number AS voucher_no,
                       v.total_debit AS net_amount,
                       v.total_debit AS gross_amount,
                       COALESCE(pm.code, 'CASH') AS payment_mode,
                       (SELECT l.name FROM voucher_entries ve JOIN ledgers l ON l.id = ve.ledger_id
                        WHERE ve.voucher_id = v.id ORDER BY (l.party_type IN ('CUSTOMER','SUPPLIER','KARIGAR')) DESC, ve.id ASC LIMIT 1) AS account_name,
                       (SELECT l.name FROM voucher_entries ve JOIN ledgers l ON l.id = ve.ledger_id
                        WHERE ve.voucher_id = v.id ORDER BY (l.party_type IN ('CUSTOMER','SUPPLIER','KARIGAR')) DESC, ve.id ASC LIMIT 1 OFFSET 1) AS second_account_name
                FROM vouchers v
                LEFT JOIN payment_modes pm ON pm.id = v.payment_mode_id
                WHERE $whereStr
                ORDER BY v.voucher_date DESC, v.id DESC
                LIMIT :limit OFFSET :offset
            ");
            foreach ($params as $k => $v2) $stmt->bindValue(':' . $k, $v2);
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rows as &$r) {
                $r['voucher_type'] = self::toUiVoucherType((string)$r['voucher_type']);
                $r['series'] = $r['reference_no'] ? preg_replace('/[-\\/]?[0-9]+$/', '', (string)$r['reference_no']) : self::defaultSeriesForType($r['voucher_type']);
                if (preg_match('/(\d+)$/', (string)$r['voucher_number'], $m)) {
                    $r['voucher_no'] = (int)$m[1];
                }
            }
            echo json_encode(['success' => true, 'data' => $rows, 'total' => $total, 'page' => $page, 'limit' => $limit]);
            return;
        }
        $where = ["v.voucher_type IN ('SALE','RECEIPT','PAYMENT','CONTRA','JOURNAL','PURCHASE')", "v.deleted_at IS NULL"];
        $params = [];

        if (!empty($_GET['voucher_type'])) {
            $where[] = 'v.voucher_type = :vtype';
            $params['vtype'] = $_GET['voucher_type'];
        }
        if (!empty($_GET['from'])) {
            $where[] = 'v.voucher_date >= :from';
            $params['from'] = $_GET['from'];
        }
        if (!empty($_GET['to'])) {
            $where[] = 'v.voucher_date <= :to';
            $params['to'] = $_GET['to'];
        }
        if (!empty($_GET['search'])) {
            $where[] = '(v.narration LIKE :search1 OR v.voucher_no LIKE :search2 OR a.name LIKE :search3)';
            $q = '%' . $_GET['search'] . '%';
            $params['search1'] = $q;
            $params['search2'] = $q;
            $params['search3'] = $q;
        }

        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = max(1, min(100, (int)($_GET['limit'] ?? 20)));
        $offset = ($page - 1) * $limit;
        $whereStr = implode(' AND ', $where);

        $countStmt = $db->prepare("SELECT COUNT(*) FROM vouchers v LEFT JOIN accounts a ON a.id = v.account_id WHERE $whereStr");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $stmt = $db->prepare("
            SELECT v.*, a.name AS account_name, a.mobile AS account_mobile,
                   sa.name AS second_account_name
            FROM vouchers v
            LEFT JOIN accounts a ON a.id = v.account_id
            LEFT JOIN accounts sa ON sa.id = v.second_account_id
            WHERE $whereStr
            ORDER BY v.voucher_date DESC, v.id DESC
            LIMIT :limit OFFSET :offset
        ");
        foreach ($params as $k => $v2) $stmt->bindValue(':' . $k, $v2);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode(['success' => true, 'data' => $rows, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    public static function view(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }

        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $stmt = $db->prepare("
                SELECT v.*,
                       v.total_debit AS net_amount,
                       v.total_debit AS gross_amount,
                       COALESCE(pm.code, 'CASH') AS payment_mode,
                       b.name AS branch_name, b.phone AS branch_phone, b.address AS branch_address, b.city AS branch_city
                FROM vouchers v
                LEFT JOIN payment_modes pm ON pm.id = v.payment_mode_id
                LEFT JOIN branches b ON b.id = v.branch_id
                WHERE v.id = :id
            ");
            $stmt->execute(['id' => $id]);
            $voucher = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$voucher) { http_response_code(404); echo json_encode(['success' => false, 'message' => 'Not found']); return; }

            $dbType = (string)$voucher['voucher_type'];
            $voucher['voucher_type'] = self::toUiVoucherType($dbType);
            $voucher['series'] = self::defaultSeriesForType($voucher['voucher_type']);
            $voucher['voucher_no'] = preg_match('/(\d+)$/', (string)$voucher['voucher_number'], $m) ? (int)$m[1] : $id;

            $entries = $db->prepare("
                SELECT ve.*, l.name AS ledger_name, l.code AS ledger_code, l.id AS account_ref_id, l.party_type, ag.name AS group_name
                FROM voucher_entries ve
                JOIN ledgers l ON l.id = ve.ledger_id
                LEFT JOIN account_groups ag ON ag.id = l.account_group_id
                WHERE ve.voucher_id = :id
                ORDER BY ve.id ASC
            ");
            $entries->execute(['id' => $id]);
            $entryRows = $entries->fetchAll(PDO::FETCH_ASSOC);
            foreach ($entryRows as &$er) {
                $er['narration'] = $er['line_narration'] ?? '';
                $er['sub_account'] = '';
            }
            $voucher['entries'] = $entryRows;

            // Derive primary party account & name
            foreach ($entryRows as $er) {
                if (in_array($er['party_type'] ?? '', ['CUSTOMER', 'SUPPLIER', 'KARIGAR'], true)) {
                    $voucher['account_name'] = $er['ledger_name'];
                    $voucher['account_id'] = (int)$er['ledger_id'];
                    break;
                }
            }
            if (empty($voucher['account_name']) && !empty($entryRows[0])) {
                $voucher['account_name'] = $entryRows[0]['ledger_name'];
                $voucher['account_id'] = (int)$entryRows[0]['ledger_id'];
            }

            $viStmt = $db->prepare("
                SELECT vi.*, i.item_name AS item_name, m.name AS category_metal_type
                FROM voucher_items vi
                LEFT JOIN items i ON i.id = vi.item_id
                LEFT JOIN metals m ON m.id = i.metal_id
                WHERE vi.voucher_id = :id
                ORDER BY vi.id ASC
            ");
            $viStmt->execute(['id' => $id]);
            $allItems = $viStmt->fetchAll(PDO::FETCH_ASSOC);
            $voucher['items'] = array_values(array_filter($allItems, fn($r) => ($r['entry_kind'] ?? 'ITEM') === 'ITEM'));
            $voucher['material_entries'] = array_values(array_filter($allItems, fn($r) => in_array($r['entry_kind'] ?? '', ['METAL_RECEIPT', 'METAL_PAYMENT'], true)));

            // If linked to sales/purchases and voucher_items is empty, hydrate from sale_items / purchase_items
            if (empty($voucher['items']) && !empty($voucher['reference_id'])) {
                if ($voucher['reference_type'] === 'SALE') {
                    $siStmt = $db->prepare("SELECT id, item_id, item_name, line_type AS item_type, qty AS pieces, gross_weight, less_weight, net_weight, purity_percent AS purity_touch, wastage_percent, fine_weight, rate AS metal_rate_per_gram, labour_charges AS labour_rate, labour_on, other_charges AS other_amount, line_total AS total_item_amount, remarks FROM sale_items WHERE sale_id = ? ORDER BY id ASC");
                    $siStmt->execute([(int)$voucher['reference_id']]);
                    $voucher['items'] = $siStmt->fetchAll(PDO::FETCH_ASSOC);
                } elseif ($voucher['reference_type'] === 'PURCHASE') {
                    $piStmt = $db->prepare("SELECT id, item_id, item_name, line_type AS item_type, qty AS pieces, gross_weight, less_weight, net_weight, purity_percent AS purity_touch, wastage_percent, fine_weight, rate AS metal_rate_per_gram, labour_charges AS labour_rate, labour_on, other_charges AS other_amount, line_total AS total_item_amount, remarks FROM purchase_items WHERE purchase_id = ? ORDER BY id ASC");
                    $piStmt->execute([(int)$voucher['reference_id']]);
                    $voucher['items'] = $piStmt->fetchAll(PDO::FETCH_ASSOC);
                }
            }

            $psStmt = $db->prepare("
                SELECT ps.*, l.name AS ledger_name, l.code AS ledger_code
                FROM payment_splits ps
                LEFT JOIN ledgers l ON l.id = ps.ledger_id
                WHERE ps.voucher_id = :id
                ORDER BY ps.id ASC
            ");
            $psStmt->execute(['id' => $id]);
            $voucher['payment_entries'] = $psStmt->fetchAll(PDO::FETCH_ASSOC);

            $adjStmt = $db->prepare("
                SELECT va.*, l.name AS account_name
                FROM voucher_adjustments va
                LEFT JOIN ledgers l ON l.id = va.account_id
                WHERE va.voucher_id = :id
                ORDER BY va.id ASC
            ");
            $adjStmt->execute(['id' => $id]);
            $voucher['adjustments'] = $adjStmt->fetchAll(PDO::FETCH_ASSOC);

            $prevStmt = $db->prepare("SELECT id FROM vouchers WHERE voucher_type = :vtype AND status != 'CANCELLED' AND id < :id ORDER BY id DESC LIMIT 1");
            $prevStmt->execute(['vtype' => $dbType, 'id' => $id]);
            $voucher['prev_id'] = $prevStmt->fetchColumn() ?: null;

            $nextStmt = $db->prepare("SELECT id FROM vouchers WHERE voucher_type = :vtype AND status != 'CANCELLED' AND id > :id ORDER BY id ASC LIMIT 1");
            $nextStmt->execute(['vtype' => $dbType, 'id' => $id]);
            $voucher['next_id'] = $nextStmt->fetchColumn() ?: null;

            $allocs = $db->prepare("SELECT * FROM voucher_allocations WHERE voucher_id = :id ORDER BY id ASC");
            $allocs->execute(['id' => $id]);
            $voucher['allocations'] = $allocs->fetchAll(PDO::FETCH_ASSOC);
            $voucher['return_summary'] = ['gold' => 0, 'silver' => 0, 'amount' => 0, 'pieces' => 0, 'weight' => 0];

            echo json_encode(['success' => true, 'data' => $voucher]);
            return;
        }
        $stmt = $db->prepare("
            SELECT v.*, a.name AS account_name, a.mobile AS account_mobile, a.city AS account_city,
                   sa.name AS second_account_name,
                   b.name AS branch_name, b.phone AS branch_phone, b.address AS branch_address, b.city AS branch_city
            FROM vouchers v
            LEFT JOIN accounts a ON a.id = v.account_id
            LEFT JOIN accounts sa ON sa.id = v.second_account_id
            LEFT JOIN branches b ON b.id = v.branch_id
            WHERE v.id = :id
        ");
        $stmt->execute(['id' => $id]);
        $voucher = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$voucher) { http_response_code(404); echo json_encode(['success' => false, 'message' => 'Not found']); return; }

        // Get journal entries
        $entries = $db->prepare("
            SELECT ve.*, l.ledger_name, l.ledger_code, l.account_ref_id, ag.name AS group_name
            FROM voucher_entries ve
            JOIN ledgers l ON l.id = ve.ledger_id
            LEFT JOIN account_groups ag ON ag.id = l.group_id
            WHERE ve.voucher_id = :id
            ORDER BY ve.id ASC
        ");
        $entries->execute(['id' => $id]);
        $voucher['entries'] = $entries->fetchAll(PDO::FETCH_ASSOC);

        // Get voucher items & material entries
        $viStmt = $db->prepare("
            SELECT vi.*, i.name AS item_name, c.metal_type AS category_metal_type, ps.name AS stamp_name
            FROM voucher_items vi
            LEFT JOIN items i ON i.id = vi.item_id
            LEFT JOIN categories c ON c.id = i.category_id
            LEFT JOIN purity_stamps ps ON ps.id = vi.purity_stamp_id
            WHERE vi.voucher_id = :id
            ORDER BY vi.id ASC
        ");
        $viStmt->execute(['id' => $id]);
        $allItems = $viStmt->fetchAll(PDO::FETCH_ASSOC);
        $voucher['items'] = array_values(array_filter($allItems, fn($r) => ($r['entry_kind'] ?? 'ITEM') === 'ITEM'));
        $voucher['material_entries'] = array_values(array_filter($allItems, fn($r) => in_array($r['entry_kind'] ?? '', ['METAL_RECEIPT', 'METAL_PAYMENT'], true)));

        // Get payment splits
        $psStmt = $db->prepare("
            SELECT ps.*, l.ledger_name, l.ledger_code
            FROM payment_splits ps
            LEFT JOIN ledgers l ON l.id = ps.ledger_id
            WHERE ps.voucher_id = :id
            ORDER BY ps.id ASC
        ");
        $psStmt->execute(['id' => $id]);
        $voucher['payment_entries'] = $psStmt->fetchAll(PDO::FETCH_ASSOC);

        // Get voucher adjustments (Adjust, Gold Bhav, Silver Bhav, Transfer, Balance Adjust, Commission)
        $adjStmt = $db->prepare("
            SELECT va.*, l.ledger_name AS account_name
            FROM voucher_adjustments va
            LEFT JOIN ledgers l ON l.id = va.account_id
            WHERE va.voucher_id = :id
            ORDER BY va.id ASC
        ");
        $adjStmt->execute(['id' => $id]);
        $voucher['adjustments'] = $adjStmt->fetchAll(PDO::FETCH_ASSOC);

        // Adjacent voucher IDs (Previous / Next) for same voucher_type
        $prevStmt = $db->prepare("
            SELECT id FROM vouchers
            WHERE voucher_type = :vtype AND deleted_at IS NULL
              AND (voucher_no < :vno OR (voucher_no = :vno2 AND id < :id))
            ORDER BY voucher_no DESC, id DESC LIMIT 1
        ");
        $prevStmt->execute(['vtype' => $voucher['voucher_type'], 'vno' => $voucher['voucher_no'], 'vno2' => $voucher['voucher_no'], 'id' => $id]);
        $voucher['prev_id'] = $prevStmt->fetchColumn() ?: null;

        $nextStmt = $db->prepare("
            SELECT id FROM vouchers
            WHERE voucher_type = :vtype AND deleted_at IS NULL
              AND (voucher_no > :vno OR (voucher_no = :vno2 AND id > :id))
            ORDER BY voucher_no ASC, id ASC LIMIT 1
        ");
        $nextStmt->execute(['vtype' => $voucher['voucher_type'], 'vno' => $voucher['voucher_no'], 'vno2' => $voucher['voucher_no'], 'id' => $id]);
        $voucher['next_id'] = $nextStmt->fetchColumn() ?: null;

        // Get invoice allocations
        $allocs = $db->prepare("SELECT * FROM voucher_allocations WHERE voucher_id = :id ORDER BY id ASC");
        $allocs->execute(['id' => $id]);
        $voucher['allocations'] = $allocs->fetchAll(PDO::FETCH_ASSOC);

        // Linked Purchase Returns summary (if any)
        $vNoStr = trim((string)($voucher['series'] ?? '')) !== ''
            ? trim((string)$voucher['series']) . '/' . (string)$voucher['voucher_no']
            : (string)$voucher['voucher_no'];
        $retStmt = $db->prepare("
            SELECT
                COALESCE(SUM(CASE WHEN UPPER(metal_type) LIKE '%GOLD%' THEN return_weight ELSE 0 END), 0) AS return_gold,
                COALESCE(SUM(CASE WHEN UPPER(metal_type) NOT LIKE '%GOLD%' THEN return_weight ELSE 0 END), 0) AS return_silver,
                COALESCE(SUM(total_amount), 0) AS return_amount,
                COALESCE(SUM(return_pieces), 0) AS return_pieces,
                COALESCE(SUM(return_weight), 0) AS return_weight
            FROM purchase_returns
            WHERE deleted_at IS NULL
              AND status = 'POSTED'
              AND (original_voucher_no = :vno1 OR original_voucher_no = :vno2)
        ");
        $retStmt->execute(['vno1' => $vNoStr, 'vno2' => (string)$voucher['voucher_no']]);
        $retRow = $retStmt->fetch(PDO::FETCH_ASSOC) ?: [];
        $voucher['return_summary'] = [
            'gold'   => round((float)($retRow['return_gold'] ?? 0), 3),
            'silver' => round((float)($retRow['return_silver'] ?? 0), 3),
            'amount' => round((float)($retRow['return_amount'] ?? 0), 2),
            'pieces' => (int)($retRow['return_pieces'] ?? 0),
            'weight' => round((float)($retRow['return_weight'] ?? 0), 3),
        ];

        echo json_encode(['success' => true, 'data' => $voucher]);
    }

    public static function getById(int $id = 0): void { self::view($id); }

    public static function branches(): void {
        $db = Database::getConnection();
        $rows = $db->query("SELECT id, code, name, city FROM branches WHERE is_active = 1 ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['success' => true, 'data' => $rows]);
    }

    public static function adjacent(): void {
        $vtype = strtoupper($_GET['voucher_type'] ?? 'RECEIPT');
        $currentId = (int)($_GET['current_id'] ?? 0);
        $direction = strtolower($_GET['direction'] ?? 'prev');
        $db = Database::getConnection();

        if (self::usesJwerpSchema($db)) {
            $dbType = self::toDbVoucherType($vtype, $db);
            if ($currentId <= 0) {
                $stmt = $db->prepare("SELECT id FROM vouchers WHERE voucher_type = :vtype AND status != 'CANCELLED' ORDER BY id DESC LIMIT 1");
                $stmt->execute(['vtype' => $dbType]);
                $id = $stmt->fetchColumn() ?: null;
                echo json_encode(['success' => true, 'id' => $id ? (int)$id : null]);
                return;
            }
            $op = $direction === 'next' ? '>' : '<';
            $ord = $direction === 'next' ? 'ASC' : 'DESC';
            $stmt = $db->prepare("SELECT id FROM vouchers WHERE voucher_type = :vtype AND status != 'CANCELLED' AND id {$op} :id ORDER BY id {$ord} LIMIT 1");
            $stmt->execute(['vtype' => $dbType, 'id' => $currentId]);
            $id = $stmt->fetchColumn() ?: null;
            echo json_encode(['success' => true, 'id' => $id ? (int)$id : null]);
            return;
        }

        if ($currentId <= 0) {
            // From a new voucher, "prev" returns the latest saved voucher of this type
            $stmt = $db->prepare("
                SELECT id FROM vouchers
                WHERE voucher_type = :vtype AND deleted_at IS NULL
                ORDER BY voucher_no DESC, id DESC LIMIT 1
            ");
            $stmt->execute(['vtype' => $vtype]);
            $id = $stmt->fetchColumn() ?: null;
            echo json_encode(['success' => true, 'id' => $id ? (int)$id : null]);
            return;
        }

        $curStmt = $db->prepare("SELECT voucher_no FROM vouchers WHERE id = :id LIMIT 1");
        $curStmt->execute(['id' => $currentId]);
        $curNo = $curStmt->fetchColumn();
        if ($curNo === false) {
            echo json_encode(['success' => true, 'id' => null]);
            return;
        }

        if ($direction === 'next') {
            $stmt = $db->prepare("
                SELECT id FROM vouchers
                WHERE voucher_type = :vtype AND deleted_at IS NULL
                  AND (voucher_no > :vno OR (voucher_no = :vno2 AND id > :id))
                ORDER BY voucher_no ASC, id ASC LIMIT 1
            ");
        } else {
            $stmt = $db->prepare("
                SELECT id FROM vouchers
                WHERE voucher_type = :vtype AND deleted_at IS NULL
                  AND (voucher_no < :vno OR (voucher_no = :vno2 AND id < :id))
                ORDER BY voucher_no DESC, id DESC LIMIT 1
            ");
        }
        $stmt->execute(['vtype' => $vtype, 'vno' => (int)$curNo, 'vno2' => (int)$curNo, 'id' => $currentId]);
        $id = $stmt->fetchColumn() ?: null;
        echo json_encode(['success' => true, 'id' => $id ? (int)$id : null]);
    }

    public static function openInvoices(): void {
        $vtype = strtoupper($_GET['voucher_type'] ?? 'RECEIPT');
        $accountId = (int)($_GET['account_id'] ?? 0);
        if (!$accountId) {
            echo json_encode(['success' => true, 'data' => []]);
            return;
        }
        $invoices = VoucherAllocationService::getOpenInvoicesForParty($vtype, $accountId);
        echo json_encode(['success' => true, 'data' => $invoices]);
    }

    public static function create(): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $voucherType = strtoupper($data['voucher_type'] ?? '');
        $allowedTypes = ['SALE','RECEIPT','PAYMENT','CONTRA','JOURNAL','PURCHASE'];
        if (!in_array($voucherType, $allowedTypes)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Invalid voucher type']);
            return;
        }
        if ($voucherType === 'SALE' && isset($data['payment_entries'])) {
            $data['entries'] = self::buildSaleEntries($data);
        }
        $hasEntries = !empty($data['entries']) && is_array($data['entries']);
        $hasPurchaseItems = in_array($voucherType, ['PURCHASE','SALE']) && (!empty($data['purchase_items']) || !empty($data['material_entries']));
        if (empty($data['account_id']) && !$hasEntries && !$hasPurchaseItems) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Account is required']);
            return;
        }
        $amount = (float)($data['amount'] ?? $data['net_amount'] ?? 0);
        if ($amount <= 0 && $hasEntries) {
            $amount = array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['credit'] ?? $e['credit_amount'] ?? 0), 0.0);
        }
        if ($amount <= 0 && !$hasPurchaseItems) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Amount must be greater than zero']);
            return;
        }

        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $db->beginTransaction();
            try {
                $dbType = self::toDbVoucherType($voucherType, $db);
                $defaultSeries = self::defaultSeriesForType($voucherType);
                $series = strtoupper(trim((string)($data['series'] ?? $defaultSeries))) ?: $defaultSeries;
                $branchId = max(1, (int)($data['branch_id'] ?? 1));
                $vDate = $data['voucher_date'] ?? date('Y-m-d');
                $requestedNo = isset($data['voucher_no']) ? (int)$data['voucher_no'] : 0;

                if ($requestedNo > 0) {
                    $voucherNumber = $series . '-' . str_pad((string)$requestedNo, 4, '0', STR_PAD_LEFT);
                    $dup = $db->prepare("SELECT id FROM vouchers WHERE voucher_number = :vn LIMIT 1");
                    $dup->execute(['vn' => $voucherNumber]);
                    if ($dup->fetchColumn()) {
                        throw new \Exception("Duplicate voucher number {$voucherNumber} already exists.");
                    }
                    $nextNo = $requestedNo;
                } else {
                    $cntStmt = $db->prepare("SELECT COUNT(*) FROM vouchers WHERE voucher_type = :vt");
                    $cntStmt->execute(['vt' => $dbType]);
                    $nextNo = ((int)$cntStmt->fetchColumn()) + 1;
                    $voucherNumber = $series . '-' . str_pad((string)$nextNo, 4, '0', STR_PAD_LEFT);
                }

                $pmode = strtoupper((string)($data['payment_mode'] ?? 'CASH'));
                $pmStmt = $db->prepare("SELECT id FROM payment_modes WHERE UPPER(code) = :c LIMIT 1");
                $pmStmt->execute(['c' => $pmode]);
                $pmId = (int)($pmStmt->fetchColumn() ?: 1);
                $fyId = (int)($db->query("SELECT id FROM financial_years ORDER BY id DESC LIMIT 1")->fetchColumn() ?: 1);

                $totalDr = $amount;
                $totalCr = $amount;
                if ($hasEntries) {
                    $totalDr = array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['debit'] ?? $e['debit_amount'] ?? 0), 0.0);
                    $totalCr = array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['credit'] ?? $e['credit_amount'] ?? 0), 0.0);
                }

                $vStmt = $db->prepare("
                    INSERT INTO vouchers (company_id, branch_id, financial_year_id, voucher_number, voucher_date, voucher_type,
                        reference_type, reference_id, reference_no, payment_mode_id, total_debit, total_credit, narration, status, created_by)
                    VALUES (1, :branch_id, :fy_id, :vnum, :vdate, :vtype,
                        NULL, NULL, :ref_no, :pm_id, :tdr, :tcr, :narr, 'POSTED', 1)
                ");
                $vStmt->execute([
                    'branch_id' => $branchId,
                    'fy_id'     => $fyId,
                    'vnum'      => $voucherNumber,
                    'vdate'     => $vDate,
                    'vtype'     => $dbType,
                    'ref_no'    => $voucherNumber,
                    'pm_id'     => $pmId,
                    'tdr'       => round($totalDr, 2),
                    'tcr'       => round($totalCr, 2),
                    'narr'      => $data['narration'] ?? null,
                ]);
                $voucherId = (int)$db->lastInsertId();

                if ($hasEntries) {
                    $normalized = [];
                    foreach ($data['entries'] as $e) {
                        $normalized[] = [
                            'ledger_id'   => (int)$e['ledger_id'],
                            'sub_account' => $e['sub_account'] ?? null,
                            'debit'       => (float)($e['debit'] ?? $e['debit_amount'] ?? 0),
                            'credit'      => (float)($e['credit'] ?? $e['credit_amount'] ?? 0),
                            'narration'   => $e['narration'] ?? ($data['narration'] ?? ''),
                        ];
                    }
                    if (!in_array($voucherType, ['PURCHASE', 'SALE'], true) || empty($data['payment_entries'])) {
                        self::assertNoSameAccountBothSides($normalized);
                    }
                    self::applyPartyFine($normalized, $data, $voucherType);
                    AccountingEngine::post($voucherId, $dbType, $vDate, $normalized, $data['narration'] ?? '');
                } elseif ($amount > 0) {
                    $entries = self::buildAutoEntries($voucherType, $data, $db);
                    if (empty($entries)) {
                        throw new \Exception("Unable to build balanced accounting entries for {$voucherType}.");
                    }
                    self::applyPartyFine($entries, $data, $voucherType);
                    AccountingEngine::post($voucherId, $dbType, $vDate, $entries, $data['narration'] ?? '');
                } elseif ($voucherType === 'PURCHASE') {
                    $entries = [];
                    self::applyPartyFine($entries, $data, $voucherType);
                    if (!empty($entries)) {
                        AccountingEngine::post($voucherId, $dbType, $vDate, $entries, $data['narration'] ?? '');
                    }
                }

                if (isset($data['purchase_items']) && is_array($data['purchase_items'])) {
                    self::savePurchaseItems($db, $voucherId, $data['purchase_items']);
                }
                if (isset($data['material_entries']) && is_array($data['material_entries'])) {
                    self::saveMaterialEntries($db, $voucherId, $data['material_entries']);
                }
                if (isset($data['payment_entries']) && is_array($data['payment_entries'])) {
                    self::savePaymentEntries($db, $voucherId, $amount, $data['payment_entries'], $voucherType === 'SALE');
                }
                if (isset($data['adjustments']) && is_array($data['adjustments'])) {
                    self::saveAdjustments($db, $voucherId, $data['adjustments']);
                }

                $db->commit();
                echo json_encode(['success' => true, 'message' => 'Voucher created', 'voucher_id' => $voucherId, 'voucher_no' => $nextNo, 'series' => $series]);
            } catch (\Exception $e) {
                $db->rollBack();
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => $e->getMessage()]);
            }
            return;
        }
        $db->beginTransaction();
        try {
            $defaultSeries = self::defaultSeriesForType($voucherType);
            $series = strtoupper(trim((string)($data['series'] ?? $defaultSeries))) ?: $defaultSeries;
            $branchId = max(1, (int)($data['branch_id'] ?? 1));
            $isPdc = !empty($data['is_pdc']) ? 1 : 0;

            $requestedNo = isset($data['voucher_no']) ? (int)$data['voucher_no'] : 0;
            if ($requestedNo > 0) {
                $dupStmt = $db->prepare("SELECT id FROM vouchers WHERE series = :series AND voucher_no = :vno AND branch_id = :branch_id LIMIT 1");
                $dupStmt->execute(['series' => $series, 'vno' => $requestedNo, 'branch_id' => $branchId]);
                if ($dupStmt->fetchColumn()) {
                    throw new \Exception("Duplicate voucher number {$requestedNo} already exists in series '{$series}'.");
                }
                $nextNo = $requestedNo;
            } else {
                $stmt = $db->prepare("SELECT MAX(voucher_no) FROM vouchers WHERE series = :series AND branch_id = :branch_id");
                $stmt->execute(['series' => $series, 'branch_id' => $branchId]);
                $nextNo = ((int)$stmt->fetchColumn()) + 1;
            }

            $vDate = $data['voucher_date'] ?? date('Y-m-d');
            $paymentMode = strtoupper($data['payment_mode'] ?? 'CASH');

            $accId = (int)($data['account_id'] ?? 0);
            $secAccId = !empty($data['second_account_id']) ? (int)$data['second_account_id'] : null;
            if ($accId <= 0 && $hasEntries) {
                [$accId, $secAccId] = self::resolveAccountsFromEntries($data['entries'], $db);
            }
            $accId = self::ensureValidAccountId($db, $accId, $hasEntries ? $data['entries'] : []);
            if ($secAccId !== null && !self::accountExists($db, $secAccId)) {
                $secAccId = null;
            }

            $vStmt = $db->prepare("
                INSERT INTO vouchers (voucher_no, series, branch_id, voucher_type, voucher_date, credit_days,
                    account_id, second_account_id, final_account_id, gross_amount, discount_amount, adjustment_amount,
                    net_amount, payment_mode, is_pdc, narration, material_narration, status, created_at, updated_at)
                VALUES (:vno, :series, :branch_id, :vtype, :vdate, :cdays,
                    :acc_id, :sec_acc_id, :fin_acc_id, :gross, :disc, :adj,
                    :amount, :pmode, :is_pdc, :narration, :mnarr, 'POSTED', NOW(), NOW())
            ");
            $vStmt->execute([
                'vno'        => $nextNo,
                'series'     => $series,
                'branch_id'  => $branchId,
                'vtype'      => $voucherType,
                'vdate'      => $vDate,
                'cdays'      => max(0, (int)($data['credit_days'] ?? 0)),
                'acc_id'     => $accId,
                'sec_acc_id' => $secAccId,
                'fin_acc_id' => !empty($data['final_account_id']) ? (int)$data['final_account_id'] : null,
                'gross'      => round((float)($data['gross_amount'] ?? $amount), 2),
                'disc'       => round((float)($data['discount_amount'] ?? 0), 2),
                'adj'        => round((float)($data['adjustment_amount'] ?? 0), 2),
                'amount'     => $amount,
                'pmode'      => $paymentMode,
                'is_pdc'     => $isPdc,
                'narration'  => $data['narration'] ?? null,
                'mnarr'      => $data['material_narration'] ?? null,
            ]);
            $voucherId = (int)$db->lastInsertId();
            self::saveFinalWeights($db, $voucherId, $data);

            // Post accounting entries
            if ($hasEntries) {
                $normalized = [];
                foreach ($data['entries'] as $e) {
                    $normalized[] = [
                        'ledger_id'   => (int)$e['ledger_id'],
                        'sub_account' => $e['sub_account'] ?? null,
                        'debit'       => (float)($e['debit'] ?? $e['debit_amount'] ?? 0),
                        'credit'      => (float)($e['credit'] ?? $e['credit_amount'] ?? 0),
                        'narration'   => $e['narration'] ?? ($data['narration'] ?? ''),
                    ];
                }
                if (!in_array($voucherType, ['PURCHASE','SALE']) || empty($data['payment_entries'])) {
                    self::assertNoSameAccountBothSides($normalized);
                }
                self::appendAdjustmentAndFinalCashEntries($normalized, $data, $voucherType);
                self::applyPartyFine($normalized, $data, $voucherType);
                AccountingEngine::post($voucherId, $voucherType, $vDate, $normalized, $data['narration'] ?? '');
            } else {
                if ($amount > 0) {
                    $data['account_id'] = $accId;
                    $entries = self::buildAutoEntries($voucherType, $data, $db);
                    if (empty($entries)) {
                        throw new \Exception("Unable to build balanced accounting entries for {$voucherType}.");
                    }
                    self::appendAdjustmentAndFinalCashEntries($entries, $data, $voucherType);
                    self::applyPartyFine($entries, $data, $voucherType);
                    AccountingEngine::post($voucherId, $voucherType, $vDate, $entries, $data['narration'] ?? '');
                } elseif (!in_array($voucherType, ['PURCHASE', 'SALE'], true)) {
                    throw new \Exception("Unable to build balanced accounting entries for {$voucherType}.");
                } else {
                    $entries = [];
                    self::appendAdjustmentAndFinalCashEntries($entries, $data, $voucherType);
                    self::applyPartyFine($entries, $data, $voucherType);
                    if (!empty($entries)) {
                        AccountingEngine::post($voucherId, $voucherType, $vDate, $entries, $data['narration'] ?? '');
                    }
                }
            }

            // Apply invoice allocations for RECEIPT / PAYMENT
            if (in_array($voucherType, ['RECEIPT', 'PAYMENT']) && !empty($data['account_id'])) {
                $allocations = is_array($data['allocations'] ?? null) ? $data['allocations'] : [];
                VoucherAllocationService::applyAllocations($voucherId, $voucherType, $accId, $amount, $allocations);
            }

            // Persist Purchase Item Entries if provided
            if (isset($data['purchase_items']) && is_array($data['purchase_items'])) {
                self::savePurchaseItems($db, $voucherId, $data['purchase_items']);
            }

            // Persist Purchase Material Entries if provided
            if (isset($data['material_entries']) && is_array($data['material_entries'])) {
                self::saveMaterialEntries($db, $voucherId, $data['material_entries']);
            }

            // Persist Payment Splits & update voucher paid/outstanding balance if provided
            if (isset($data['payment_entries']) && is_array($data['payment_entries'])) {
                self::savePaymentEntries($db, $voucherId, $amount, $data['payment_entries'], $voucherType === 'SALE');
            }

            // Persist Voucher Adjustments (Adjust, Gold/Silver Bhav, Transfer, Balance Adjust, Commission)
            if (isset($data['adjustments']) && is_array($data['adjustments'])) {
                self::saveAdjustments($db, $voucherId, $data['adjustments']);
            }

            $db->commit();
            echo json_encode(['success' => true, 'message' => 'Voucher created', 'voucher_id' => $voucherId, 'voucher_no' => $nextNo, 'series' => $series]);
        } catch (\Exception $e) {
            $db->rollBack();
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function update(int $id = 0): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        if (!$id) $id = (int)($_GET['id'] ?? $data['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }

        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $db->beginTransaction();
            try {
                $curStmt = $db->prepare("SELECT voucher_type, voucher_number, branch_id, voucher_date, total_debit FROM vouchers WHERE id = :id");
                $curStmt->execute(['id' => $id]);
                $v = $curStmt->fetch(PDO::FETCH_ASSOC);
                if (!$v) throw new \Exception('Voucher not found');

                $dbType = (string)$v['voucher_type'];
                $voucherType = self::toUiVoucherType($dbType);
                $vDate = $data['voucher_date'] ?? $v['voucher_date'];
                $branchId = max(1, (int)($data['branch_id'] ?? $v['branch_id'] ?? 1));

                if ($voucherType === 'SALE' && isset($data['payment_entries'])) {
                    $data['entries'] = self::buildSaleEntries($data);
                }
                $hasEntries = !empty($data['entries']) && is_array($data['entries']);
                $amount = (float)($data['amount'] ?? $data['net_amount'] ?? $v['total_debit']);
                if ($hasEntries && !isset($data['amount']) && !isset($data['net_amount'])) {
                    $amount = array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['credit'] ?? $e['credit_amount'] ?? 0), 0.0);
                }
                $totalDr = $hasEntries
                    ? array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['debit'] ?? $e['debit_amount'] ?? 0), 0.0)
                    : $amount;
                $totalCr = $hasEntries
                    ? array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['credit'] ?? $e['credit_amount'] ?? 0), 0.0)
                    : $amount;

                $db->prepare("
                    UPDATE vouchers SET branch_id = :branch_id, voucher_date = :vdate,
                        total_debit = :tdr, total_credit = :tcr, narration = :narr, updated_at = NOW()
                    WHERE id = :id
                ")->execute([
                    'branch_id' => $branchId,
                    'vdate'     => $vDate,
                    'tdr'       => round($totalDr, 2),
                    'tcr'       => round($totalCr, 2),
                    'narr'      => $data['narration'] ?? null,
                    'id'        => $id,
                ]);

                if ($hasEntries) {
                    $normalized = [];
                    foreach ($data['entries'] as $e) {
                        $normalized[] = [
                            'ledger_id'   => (int)$e['ledger_id'],
                            'sub_account' => $e['sub_account'] ?? null,
                            'debit'       => (float)($e['debit'] ?? $e['debit_amount'] ?? 0),
                            'credit'      => (float)($e['credit'] ?? $e['credit_amount'] ?? 0),
                            'narration'   => $e['narration'] ?? ($data['narration'] ?? ''),
                        ];
                    }
                    if (!in_array($voucherType, ['PURCHASE', 'SALE'], true) || empty($data['payment_entries'])) {
                        self::assertNoSameAccountBothSides($normalized);
                    }
                    self::applyPartyFine($normalized, $data, $voucherType);
                    AccountingEngine::post($id, $dbType, $vDate, $normalized, $data['narration'] ?? '');
                } else {
                    $entries = self::buildAutoEntries($voucherType, array_merge($data, ['amount' => $amount]), $db);
                    self::applyPartyFine($entries, $data, $voucherType);
                    if (!empty($entries)) {
                        AccountingEngine::post($id, $dbType, $vDate, $entries, $data['narration'] ?? '');
                    }
                }

                if (isset($data['purchase_items']) && is_array($data['purchase_items'])) {
                    self::savePurchaseItems($db, $id, $data['purchase_items']);
                }
                if (isset($data['material_entries']) && is_array($data['material_entries'])) {
                    self::saveMaterialEntries($db, $id, $data['material_entries']);
                }
                if (isset($data['payment_entries']) && is_array($data['payment_entries'])) {
                    self::savePaymentEntries($db, $id, $amount, $data['payment_entries'], $voucherType === 'SALE');
                }
                if (isset($data['adjustments']) && is_array($data['adjustments'])) {
                    self::saveAdjustments($db, $id, $data['adjustments']);
                }

                $db->commit();
                echo json_encode(['success' => true, 'message' => 'Voucher updated', 'voucher_id' => $id]);
            } catch (\Exception $e) {
                $db->rollBack();
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => $e->getMessage()]);
            }
            return;
        }
        $db->beginTransaction();
        try {
            $curStmt = $db->prepare("SELECT voucher_type, voucher_no, series, branch_id, is_pdc, voucher_date, account_id, second_account_id, net_amount, material_narration FROM vouchers WHERE id = :id");
            $curStmt->execute(['id' => $id]);
            $v = $curStmt->fetch(PDO::FETCH_ASSOC);
            if (!$v) throw new \Exception('Voucher not found');

            $voucherType = $v['voucher_type'];
            $vDate = $data['voucher_date'] ?? $v['voucher_date'];
            $defaultSeries = self::defaultSeriesForType($voucherType);
            $series = strtoupper(trim((string)($data['series'] ?? $v['series'] ?? $defaultSeries))) ?: $defaultSeries;
            $branchId = max(1, (int)($data['branch_id'] ?? $v['branch_id'] ?? 1));
            $voucherNo = isset($data['voucher_no']) && (int)$data['voucher_no'] > 0
                ? (int)$data['voucher_no']
                : (int)$v['voucher_no'];
            $isPdc = isset($data['is_pdc']) ? (!empty($data['is_pdc']) ? 1 : 0) : (int)$v['is_pdc'];

            // Prevent duplicate voucher number within the same series & branch
            $dupStmt = $db->prepare("SELECT id FROM vouchers WHERE series = :series AND voucher_no = :vno AND branch_id = :branch_id AND id != :id LIMIT 1");
            $dupStmt->execute(['series' => $series, 'vno' => $voucherNo, 'branch_id' => $branchId, 'id' => $id]);
            if ($dupStmt->fetchColumn()) {
                throw new \Exception("Duplicate voucher number {$voucherNo} already exists in series '{$series}'.");
            }

            if ($voucherType === 'SALE' && isset($data['payment_entries'])) {
                $data['entries'] = self::buildSaleEntries($data);
            }
            $hasEntries = !empty($data['entries']) && is_array($data['entries']);
            $accId = (int)($data['account_id'] ?? $v['account_id']);
            $secAccId = array_key_exists('second_account_id', $data)
                ? (!empty($data['second_account_id']) ? (int)$data['second_account_id'] : null)
                : ($v['second_account_id'] ? (int)$v['second_account_id'] : null);

            if ($hasEntries && empty($data['account_id'])) {
                [$resolvedAcc, $resolvedSec] = self::resolveAccountsFromEntries($data['entries'], $db);
                if ($resolvedAcc > 0) $accId = $resolvedAcc;
                if ($resolvedSec !== null) $secAccId = $resolvedSec;
            }
            $accId = self::ensureValidAccountId($db, $accId, $hasEntries ? $data['entries'] : []);
            if ($secAccId !== null && !self::accountExists($db, $secAccId)) {
                $secAccId = null;
            }

            $amount = (float)($data['amount'] ?? $data['net_amount'] ?? $v['net_amount']);
            if ($hasEntries && !isset($data['amount']) && !isset($data['net_amount'])) {
                $amount = array_reduce($data['entries'], fn($s, $e) => $s + (float)($e['credit'] ?? $e['credit_amount'] ?? 0), 0.0);
            }
            $paymentMode = strtoupper($data['payment_mode'] ?? 'CASH');

            $db->prepare("
                UPDATE vouchers SET voucher_no=:vno, series=:series, branch_id=:branch_id, is_pdc=:is_pdc,
                    voucher_date=:vdate, credit_days=:cdays, account_id=:acc_id, second_account_id=:sec_acc_id,
                    final_account_id=:fin_acc_id, gross_amount=:gross, discount_amount=:disc, adjustment_amount=:adj,
                    net_amount=:amount, payment_mode=:pmode, narration=:narration, material_narration=:mnarr, updated_at=NOW()
                WHERE id=:id
            ")->execute([
                'vno'        => $voucherNo,
                'series'     => $series,
                'branch_id'  => $branchId,
                'is_pdc'     => $isPdc,
                'vdate'      => $vDate,
                'cdays'      => max(0, (int)($data['credit_days'] ?? 0)),
                'acc_id'     => $accId,
                'sec_acc_id' => $secAccId,
                'fin_acc_id' => !empty($data['final_account_id']) ? (int)$data['final_account_id'] : null,
                'gross'      => round((float)($data['gross_amount'] ?? $amount), 2),
                'disc'       => round((float)($data['discount_amount'] ?? 0), 2),
                'adj'        => round((float)($data['adjustment_amount'] ?? 0), 2),
                'amount'     => $amount,
                'pmode'      => $paymentMode,
                'narration'  => $data['narration'] ?? null,
                'mnarr'      => array_key_exists('material_narration', $data) ? $data['material_narration'] : ($v['material_narration'] ?? null),
                'id'         => $id,
            ]);
            self::saveFinalWeights($db, $id, $data);

            if ($hasEntries) {
                $normalized = [];
                foreach ($data['entries'] as $e) {
                    $normalized[] = [
                        'ledger_id'   => (int)$e['ledger_id'],
                        'sub_account' => $e['sub_account'] ?? null,
                        'debit'       => (float)($e['debit'] ?? $e['debit_amount'] ?? 0),
                        'credit'      => (float)($e['credit'] ?? $e['credit_amount'] ?? 0),
                        'narration'   => $e['narration'] ?? ($data['narration'] ?? ''),
                    ];
                }
                if (!in_array($voucherType, ['PURCHASE','SALE']) || empty($data['payment_entries'])) {
                    self::assertNoSameAccountBothSides($normalized);
                }
                self::appendAdjustmentAndFinalCashEntries($normalized, $data, $voucherType);
                self::applyPartyFine($normalized, $data, $voucherType);
                AccountingEngine::post($id, $voucherType, $vDate, $normalized, $data['narration'] ?? '');
            } else {
                $entries = self::buildAutoEntries($voucherType, array_merge($data, ['account_id' => $accId, 'amount' => $amount]), $db);
                self::appendAdjustmentAndFinalCashEntries($entries, $data, $voucherType);
                self::applyPartyFine($entries, $data, $voucherType);
                if (!empty($entries)) {
                    AccountingEngine::post($id, $voucherType, $vDate, $entries, $data['narration'] ?? '');
                }
            }

            if (in_array($voucherType, ['RECEIPT', 'PAYMENT']) && !empty($data['account_id'])) {
                $allocations = is_array($data['allocations'] ?? null) ? $data['allocations'] : [];
                VoucherAllocationService::applyAllocations($id, $voucherType, $accId, $amount, $allocations);
            }

            if (isset($data['purchase_items']) && is_array($data['purchase_items'])) {
                self::savePurchaseItems($db, $id, $data['purchase_items']);
            }

            if (isset($data['material_entries']) && is_array($data['material_entries'])) {
                self::saveMaterialEntries($db, $id, $data['material_entries']);
            }

            if (isset($data['payment_entries']) && is_array($data['payment_entries'])) {
                self::savePaymentEntries($db, $id, $amount, $data['payment_entries'], $voucherType === 'SALE');
            }

            if (isset($data['adjustments']) && is_array($data['adjustments'])) {
                self::saveAdjustments($db, $id, $data['adjustments']);
            }

            $db->commit();
            echo json_encode(['success' => true, 'message' => 'Voucher updated', 'voucher_id' => $id]);
        } catch (\Exception $e) {
            $db->rollBack();
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function delete(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }

        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $db->beginTransaction();
            try {
                AccountingEngine::reverse($id);
                VoucherAllocationService::reverseAllocations($id);
                $db->prepare("UPDATE vouchers SET status='CANCELLED', updated_at=NOW() WHERE id=:id")->execute(['id' => $id]);
                $db->commit();
                echo json_encode(['success' => true, 'message' => 'Voucher cancelled and allocations reversed']);
            } catch (\Exception $e) {
                $db->rollBack();
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => $e->getMessage()]);
            }
            return;
        }
        $db->beginTransaction();
        try {
            AccountingEngine::reverse($id);
            VoucherAllocationService::reverseAllocations($id);
            $db->prepare("UPDATE vouchers SET status='CANCELLED', deleted_at=NOW(), unallocated_amount=0 WHERE id=:id")->execute(['id' => $id]);
            $db->commit();
            echo json_encode(['success' => true, 'message' => 'Voucher cancelled and allocations reversed']);
        } catch (\Exception $e) {
            $db->rollBack();
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    /**
     * Cancel Invoice (marks status = CANCELLED and reverses postings while keeping audit record).
     */
    public static function cancelInvoice(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }

        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $db->beginTransaction();
            try {
                AccountingEngine::reverse($id);
                VoucherAllocationService::reverseAllocations($id);
                $db->prepare("UPDATE vouchers SET status='CANCELLED', updated_at=NOW() WHERE id=:id")->execute(['id' => $id]);
                $db->commit();
                echo json_encode(['success' => true, 'message' => 'Invoice cancelled and accounting entries reversed']);
            } catch (\Exception $e) {
                $db->rollBack();
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => $e->getMessage()]);
            }
            return;
        }
        $db->beginTransaction();
        try {
            AccountingEngine::reverse($id);
            VoucherAllocationService::reverseAllocations($id);
            $db->prepare("UPDATE vouchers SET status='CANCELLED', unallocated_amount=0, updated_at=NOW() WHERE id=:id")->execute(['id' => $id]);
            $db->commit();
            echo json_encode(['success' => true, 'message' => 'Invoice cancelled and accounting entries reversed']);
        } catch (\Exception $e) {
            $db->rollBack();
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function nextVoucherNo(): void {
        $vtype = strtoupper(trim($_GET['voucher_type'] ?? 'RECEIPT'));
        $series = isset($_GET['series']) ? strtoupper(trim($_GET['series'])) : '';
        $branchId = max(1, (int)($_GET['branch_id'] ?? 1));
        if ($series === '') {
            $series = self::defaultSeriesForType($vtype);
        }
        $db = Database::getConnection();
        if (self::usesJwerpSchema($db)) {
            $dbType = self::toDbVoucherType($vtype, $db);
            $stmt = $db->prepare("SELECT COUNT(*) FROM vouchers WHERE voucher_type = :vtype");
            $stmt->execute(['vtype' => $dbType]);
            $last = (int)$stmt->fetchColumn();
            echo json_encode(['success' => true, 'next_no' => $last + 1, 'series' => $series]);
            return;
        }
        $stmt = $db->prepare("SELECT MAX(voucher_no) FROM vouchers WHERE series = :series AND branch_id = :branch_id");
        $stmt->execute(['series' => $series, 'branch_id' => $branchId]);
        $last = (int)$stmt->fetchColumn();
        echo json_encode(['success' => true, 'next_no' => $last + 1, 'series' => $series]);
    }

    public static function seriesList(): void {
        $vtype = strtoupper(trim($_GET['voucher_type'] ?? ''));
        $db = Database::getConnection();
        $defaultSeries = $vtype !== '' ? self::defaultSeriesForType($vtype) : '';

        if (self::usesJwerpSchema($db)) {
            $list = $defaultSeries !== '' ? [$defaultSeries] : ['PURCHASE M', 'SAL', 'REC', 'PAY', 'CON', 'JNL'];
            echo json_encode([
                'success' => true,
                'data' => $list,
                'default_series' => $defaultSeries !== '' ? $defaultSeries : $list[0],
            ]);
            return;
        }

        if ($vtype !== '') {
            $stmt = $db->prepare("
                SELECT DISTINCT series
                FROM vouchers
                WHERE voucher_type = :vtype AND series IS NOT NULL AND series != '' AND deleted_at IS NULL
                ORDER BY series ASC
            ");
            $stmt->execute(['vtype' => $vtype]);
        } else {
            $stmt = $db->query("
                SELECT DISTINCT series
                FROM vouchers
                WHERE series IS NOT NULL AND series != '' AND deleted_at IS NULL
                ORDER BY series ASC
            ");
        }
        $list = $stmt->fetchAll(PDO::FETCH_COLUMN) ?: [];
        $list = array_values(array_unique(array_filter(array_map(fn($s) => strtoupper(trim((string)$s)), $list))));
        if ($defaultSeries !== '' && !in_array($defaultSeries, $list, true)) {
            array_unshift($list, $defaultSeries);
        }
        echo json_encode([
            'success' => true,
            'data' => $list,
            'default_series' => $defaultSeries !== '' ? $defaultSeries : ($list[0] ?? ''),
        ]);
    }

    /**
     * Account-to-account transfer guard: a single ledger cannot be both the
     * source (credit) and destination (debit) of the same voucher.
     */
    private static function assertNoSameAccountBothSides(array $entries): void {
        $debitLedgers = [];
        $creditLedgers = [];
        foreach ($entries as $e) {
            $lid = (int)($e['ledger_id'] ?? 0);
            if ($lid <= 0) continue;
            if ((float)($e['debit'] ?? 0) > 0) $debitLedgers[$lid] = true;
            if ((float)($e['credit'] ?? 0) > 0) $creditLedgers[$lid] = true;
        }
        foreach ($debitLedgers as $lid => $_) {
            if (isset($creditLedgers[$lid])) {
                throw new \Exception('Source and destination accounts must be different. The same account cannot be debited and credited in one voucher.');
            }
        }
    }

    private static function resolveAccountsFromEntries(array $entries, PDO $db): array {
        $crAccId = 0;
        $drAccId = null;
        $anyAccId = 0;
        $stmt = $db->prepare("SELECT account_ref_id FROM ledgers WHERE id = :lid LIMIT 1");
        foreach ($entries as $e) {
            $lid = (int)($e['ledger_id'] ?? 0);
            if ($lid <= 0) continue;
            $stmt->execute(['lid' => $lid]);
            $accRef = (int)($stmt->fetchColumn() ?: 0);
            if ($accRef > 0) {
                if ($anyAccId === 0) $anyAccId = $accRef;
                $cr = (float)($e['credit'] ?? $e['credit_amount'] ?? 0);
                $dr = (float)($e['debit'] ?? $e['debit_amount'] ?? 0);
                if ($cr > 0 && $crAccId === 0) $crAccId = $accRef;
                if ($dr > 0 && $drAccId === null) $drAccId = $accRef;
            }
        }
        return [$crAccId > 0 ? $crAccId : $anyAccId, $drAccId];
    }

    /**
     * Attach the current voucher's signed fine-metal effect (gold/silver) to the party posting.
     * Purchase reduces the party metal balance, so the frontend sends negative values.
     */
    private static function accountExists(PDO $db, int $id): bool {
        if ($id <= 0) return false;
        $st = $db->prepare("SELECT 1 FROM accounts WHERE id = :id LIMIT 1");
        $st->execute(['id' => $id]);
        return (bool)$st->fetchColumn();
    }

    private static function ensureValidAccountId(PDO $db, int $accId, array $entries = []): int {
        if (self::accountExists($db, $accId)) return $accId;
        if ($accId > 0) {
            $st = $db->prepare("SELECT account_ref_id FROM ledgers WHERE id = :id LIMIT 1");
            $st->execute(['id' => $accId]);
            $refId = (int)$st->fetchColumn();
            if (self::accountExists($db, $refId)) return $refId;
        }
        if (!empty($entries)) {
            [$resolvedAcc] = self::resolveAccountsFromEntries($entries, $db);
            if (self::accountExists($db, $resolvedAcc)) return $resolvedAcc;
        }
        return (int)($db->query("SELECT id FROM accounts ORDER BY id ASC LIMIT 1")->fetchColumn() ?: 1);
    }

    private static function appendAdjustmentAndFinalCashEntries(array &$entries, array $data, string $voucherType): void {
        if (!in_array($voucherType, ['PURCHASE', 'SALE'], true)) return;
        $partyLedgerId = (int)($data['supplier_ledger_id'] ?? 0);
        if ($partyLedgerId <= 0) return;

        $finalCashPaid = round((float)($data['final_cash_paid'] ?? 0), 2);
        $finalAccId = (int)($data['final_account_id'] ?? 0);
        if ($finalCashPaid > 0 && $finalAccId > 0 && $finalAccId !== $partyLedgerId) {
            $isSale = $voucherType === 'SALE';
            $narr = 'Final Amount Cash Adjustment';
            $entries[] = ['ledger_id' => $isSale ? $finalAccId : $partyLedgerId, 'debit' => $finalCashPaid, 'credit' => 0, 'narration' => $narr];
            $entries[] = ['ledger_id' => $isSale ? $partyLedgerId : $finalAccId, 'debit' => 0, 'credit' => $finalCashPaid, 'narration' => $narr];
        }

        foreach (($data['adjustments'] ?? []) as $a) {
            $cat = strtoupper(trim((string)($a['adj_category'] ?? '')));
            if (!in_array($cat, ['TRANSFER', 'BALANCE_ADJUST', 'ADJUST', 'COMMISSION'], true)) continue;
            $accId = (int)($a['account_id'] ?? 0);
            $amt = round((float)($a['amount'] ?? 0), 2);
            if ($accId <= 0 || $amt <= 0 || $accId === $partyLedgerId) continue;

            $side = strtoupper(trim((string)($a['txn_side'] ?? 'DR')));
            $narr = trim((string)($a['narration'] ?? '')) ?: $cat;
            if ($side === 'CR') {
                $entries[] = ['ledger_id' => $partyLedgerId, 'debit' => $amt, 'credit' => 0, 'narration' => $narr];
                $entries[] = ['ledger_id' => $accId, 'debit' => 0, 'credit' => $amt, 'narration' => $narr];
            } else {
                $entries[] = ['ledger_id' => $accId, 'debit' => $amt, 'credit' => 0, 'narration' => $narr];
                $entries[] = ['ledger_id' => $partyLedgerId, 'debit' => 0, 'credit' => $amt, 'narration' => $narr];
            }
        }
    }

    private static function applyPartyFine(array &$entries, array $data, string $voucherType): void {
        if (!in_array($voucherType, ['PURCHASE','SALE'])) return;
        $supplierLedgerId = (int)($data['supplier_ledger_id'] ?? 0);
        $fineGold = round((float)($data['party_fine_gold'] ?? 0), 3);
        $fineSilver = round((float)($data['party_fine_silver'] ?? 0), 3);
        if ($supplierLedgerId <= 0 || ($fineGold == 0.0 && $fineSilver == 0.0)) return;

        $target = null;
        foreach ($entries as $i => $e) {
            if ((int)($e['ledger_id'] ?? 0) === $supplierLedgerId && (float)($voucherType === 'SALE' ? ($e['debit'] ?? $e['debit_amount'] ?? 0) : ($e['credit'] ?? $e['credit_amount'] ?? 0)) > 0) {
                $target = $i;
                break;
            }
        }
        if ($target === null) {
            foreach ($entries as $i => $e) {
                if ((int)($e['ledger_id'] ?? 0) === $supplierLedgerId) {
                    $target = $i;
                    break;
                }
            }
        }
        if ($target === null) {
            $entries[] = [
                'ledger_id'   => $supplierLedgerId,
                'debit'       => 0,
                'credit'      => 0,
                'fine_gold'   => $fineGold,
                'fine_silver' => $fineSilver,
                'narration'   => $data['narration'] ?? '',
            ];
            return;
        }

        $entries[$target]['fine_gold'] = $fineGold;
        $entries[$target]['fine_silver'] = $fineSilver;
    }

    /** Sale: Dr party / Cr Sales, plus one pair per receipt or payment. */
    private static function buildSaleEntries(array $data): array {
        $entries = self::buildAutoEntries('SALE', $data, null);
        $party = (int)($entries[0]['ledger_id'] ?? $data['supplier_ledger_id'] ?? 0);
        foreach (($data['payment_entries'] ?? []) as $p) {
            $amt = round((float)($p['amount'] ?? 0), 2);
            $ledger = (int)($p['ledger_id'] ?? 0);
            if ($amt <= 0 || !$ledger || !$party) continue;
            $in = strtoupper($p['txn_type'] ?? '') === 'RECEIPT';
            $narr = $p['narration'] ?? ($data['narration'] ?? '');
            $entries[] = ['ledger_id' => $in ? $ledger : $party, 'debit' => $amt, 'credit' => 0, 'narration' => $narr];
            $entries[] = ['ledger_id' => $in ? $party : $ledger, 'debit' => 0, 'credit' => $amt, 'narration' => $narr];
        }
        return $entries;
    }

    private static function buildAutoEntries(string $voucherType, array $data, $db): array {
        $amount = (float)($data['amount'] ?? $data['net_amount'] ?? 0);
        if ($amount <= 0) return [];

        $partyLedger = !empty($data['supplier_ledger_id']) ? (int)$data['supplier_ledger_id'] : null;
        if (!$partyLedger && !empty($data['account_id'])) {
            $partyLedger = PartyLedgerSync::syncAccount((int)$data['account_id']);
        }
        if (!$partyLedger && $voucherType === 'PURCHASE') {
            $partyLedger = PartyLedgerSync::getSystemLedger('Cash in Hand', 'Cash in Hand', 'ASSET');
        }
        if (!$partyLedger) return [];

        $cashOrBankLedger = null;
        if (!empty($data['second_account_id'])) {
            $cashOrBankLedger = PartyLedgerSync::syncAccount((int)$data['second_account_id']);
        }
        if (!$cashOrBankLedger) {
            $pmode = strtoupper($data['payment_mode'] ?? 'CASH');
            if (in_array($pmode, ['BANK', 'UPI', 'CHEQUE', 'BANK_TRANSFER'])) {
                $cashOrBankLedger = PartyLedgerSync::getSystemLedger('Bank Account', 'Bank Accounts', 'ASSET');
            } else {
                $cashOrBankLedger = PartyLedgerSync::getSystemLedger('Cash in Hand', 'Cash in Hand', 'ASSET');
            }
        }

        $narr = $data['narration'] ?? $voucherType;
        return match ($voucherType) {
            'RECEIPT' => [
                ['ledger_id' => $cashOrBankLedger, 'debit' => $amount, 'credit' => 0, 'narration' => $narr],
                ['ledger_id' => $partyLedger,      'debit' => 0, 'credit' => $amount, 'narration' => $narr],
            ],
            'PAYMENT' => [
                ['ledger_id' => $partyLedger,      'debit' => $amount, 'credit' => 0, 'narration' => $narr],
                ['ledger_id' => $cashOrBankLedger, 'debit' => 0, 'credit' => $amount, 'narration' => $narr],
            ],
            'CONTRA' => [
                ['ledger_id' => $cashOrBankLedger, 'debit' => $amount, 'credit' => 0, 'narration' => $narr],
                ['ledger_id' => $partyLedger,      'debit' => 0, 'credit' => $amount, 'narration' => $narr],
            ],
            'SALE' => [
                ['ledger_id' => $partyLedger, 'debit' => $amount, 'credit' => 0, 'narration' => $narr],
                ['ledger_id' => PartyLedgerSync::getSystemLedger('Sales Account', 'Sales Accounts', 'INCOME'), 'debit' => 0, 'credit' => $amount, 'narration' => $narr],
            ],
            'PURCHASE' => [
                ['ledger_id' => PartyLedgerSync::getSystemLedger('Purchase Account', 'Purchase Accounts', 'EXPENSE'), 'debit' => $amount, 'credit' => 0, 'narration' => $narr],
                ['ledger_id' => $partyLedger, 'debit' => 0, 'credit' => $amount, 'narration' => $narr],
            ],
            default => [],
        };
    }

    /**
     * Save Purchase Material Entries (Metal Receipt / Metal Paid) against a voucher without duplicates.
     */
    private static function saveMaterialEntries(PDO $db, int $voucherId, array $materialEntries): void {
        $db->prepare("DELETE FROM voucher_items WHERE voucher_id = :vid AND entry_kind IN ('METAL_RECEIPT', 'METAL_PAYMENT')")
           ->execute(['vid' => $voucherId]);

        $defaultStampId = (int)($db->query("SELECT id FROM purity_stamps ORDER BY id ASC LIMIT 1")->fetchColumn() ?: 1);
        // voucher_items.item_id references the Item Master (items.id) - NOT metal_stock.id or stock_items.id.
        $itemLookup = $db->prepare("
            SELECT i.id, COALESCE(NULLIF(i.name, ''), i.group_name, '') AS name, c.metal_type
            FROM items i
            LEFT JOIN categories c ON c.id = i.category_id
            WHERE i.id = :id LIMIT 1
        ");

        $insStmt = $db->prepare("
            INSERT INTO voucher_items (
                voucher_id, entry_kind, tag_id, item_id, purity_stamp_id, metal_type,
                item_description, pieces, gross_weight, less_weight, net_weight,
                purity_touch, wastage_percent, fine_weight, metal_rate_per_gram,
                metal_amount, labour_rate, labour_amount, stone_amount, total_item_amount
            ) VALUES (
                :vid, :ekind, NULL, :item_id, :stamp_id, :metal_type,
                :desc, :pieces, :gr_wt, 0.000, :net_wt,
                :tunch, 0.00, :fine_wt, :rate,
                :amt, 0.00, 0.00, 0.00, :total_amt
            )
        ");

        $netGoldFine = 0.0;
        $netSilverFine = 0.0;

        foreach (array_values($materialEntries) as $rowIdx => $row) {
            $rowNo = $rowIdx + 1;
            if (!is_array($row)) {
                continue;
            }
            $itemId = (int)($row['item_id'] ?? 0);
            $grWt = (float)($row['gross_weight'] ?? 0);
            if ($itemId <= 0 && $grWt <= 0) {
                continue; // completely blank row
            }
            if ($itemId <= 0) {
                // Previously such a row was dropped silently, losing the entered weight.
                throw new \Exception("Material entry row {$rowNo}: please select a material item.");
            }
            if ($grWt <= 0) {
                continue;
            }

            $mode = strtoupper(trim((string)($row['mode'] ?? $row['entry_kind'] ?? 'RECEIPT')));
            $entryKind = ($mode === 'PAYMENT' || $mode === 'METAL_PAYMENT') ? 'METAL_PAYMENT' : 'METAL_RECEIPT';

            $itemLookup->execute(['id' => $itemId]);
            $itemInfo = $itemLookup->fetch(PDO::FETCH_ASSOC);
            if (!$itemInfo) {
                $label = trim((string)($row['item_name'] ?? ''));
                $labelTxt = $label !== '' ? " ('{$label}')" : '';
                throw new \Exception(
                    "Invalid material item ID: {$itemId}{$labelTxt} in material entry row {$rowNo}. "
                    . "It does not exist in the Item Master. Please re-select the item and save again."
                );
            }

            $tunch = max(0.0, min(100.0, (float)($row['tunch'] ?? $row['purity_touch'] ?? 0)));
            $rate = max(0.0, (float)($row['rate'] ?? $row['metal_rate_per_gram'] ?? 0));
            $pieces = max(0, (int)($row['pieces'] ?? $row['pc'] ?? 0));

            $calc = CalculationService::calculateItemValues($grWt, 0.0, $tunch, 0.0, $rate, 0.0, 'PER_GRAM_NET', 0.0, $pieces);
            $fineWt = isset($row['fine_weight']) && (float)$row['fine_weight'] > 0
                ? round((float)$row['fine_weight'], 3)
                : $calc['fine_weight'];
            $amount = isset($row['amount']) && (float)$row['amount'] >= 0 && $rate == 0
                ? round((float)$row['amount'], 2)
                : $calc['metal_amount'];

            $metalType = strtoupper(trim((string)($row['metal_type'] ?? $itemInfo['metal_type'] ?? '')));
            if ($metalType === '') {
                $metalType = str_contains(strtoupper($itemInfo['name']), 'GOLD') ? 'GOLD' : 'SILVER';
            }

            $insStmt->execute([
                'vid'        => $voucherId,
                'ekind'      => $entryKind,
                'item_id'    => $itemId,
                'stamp_id'   => $defaultStampId,
                'metal_type' => $metalType,
                'desc'       => $itemInfo['name'],
                'pieces'     => $pieces,
                'gr_wt'      => round($grWt, 3),
                'net_wt'     => round($grWt, 3),
                'tunch'      => round($tunch, 2),
                'fine_wt'    => $fineWt,
                'rate'       => round($rate, 2),
                'amt'        => $amount,
                'total_amt'  => $amount,
            ]);

            $sign = $entryKind === 'METAL_RECEIPT' ? 1 : -1;
            if ($metalType === 'GOLD') {
                $netGoldFine += $sign * $fineWt;
            } else {
                $netSilverFine += $sign * $fineWt;
            }
        }

        if (!self::usesJwerpSchema($db)) {
            $db->prepare("UPDATE vouchers SET settled_fine_gold = :gf, settled_fine_silver = :sf WHERE id = :id")
               ->execute(['gf' => round($netGoldFine, 3), 'sf' => round($netSilverFine, 3), 'id' => $voucherId]);
        }
    }

    /**
     * Save Purchase Item Entries (entry_kind = 'ITEM') without duplicates.
     */
    private static function savePurchaseItems(PDO $db, int $voucherId, array $items): void {
        $db->prepare("DELETE FROM voucher_items WHERE voucher_id = :vid AND entry_kind = 'ITEM'")
           ->execute(['vid' => $voucherId]);

        $defaultStampId = (int)($db->query("SELECT id FROM purity_stamps ORDER BY id ASC LIMIT 1")->fetchColumn() ?: 1);
        $itemCols = $db->query('SHOW COLUMNS FROM items')->fetchAll(PDO::FETCH_COLUMN);
        $hasJwerpItems = in_array('item_name', $itemCols, true);
        $itemLookup = $hasJwerpItems
            ? $db->prepare("SELECT i.id, i.item_name AS name, COALESCE(m.name, 'SILVER') AS metal_type FROM items i LEFT JOIN metals m ON m.id = i.metal_id WHERE i.id = :id LIMIT 1")
            : $db->prepare("SELECT i.id, i.name, c.metal_type FROM items i LEFT JOIN categories c ON c.id = i.category_id WHERE i.id = :id LIMIT 1");

        $insStmt = $db->prepare("
            INSERT INTO voucher_items (
                voucher_id, entry_kind, item_type, tag_id, item_id, purity_stamp_id, metal_type,
                item_description, remarks, pieces, gross_weight, less_weight, net_weight, unit_code,
                purity_touch, wastage_percent, fine_weight, metal_rate_per_gram,
                diamond_weight, stone_weight, metal_amount, labour_rate, labour_amount, labour_on,
                stone_amount, other_amount, total_item_amount
            ) VALUES (
                :vid, 'ITEM', :item_type, NULL, :item_id, :stamp_id, :metal_type,
                :desc, :remarks, :pieces, :gr_wt, :less_wt, :net_wt, :unit_code,
                :tunch, :wastage, :fine_wt, :rate,
                :dia_wt, :stn_wt, :metal_amt, :labour_rate, :labour_amt, :labour_on,
                0.00, :other_amt, :total_amt
            )
        ");

        foreach ($items as $row) {
            $itemId = (int)($row['item_id'] ?? 0);
            $grWt = (float)($row['gross_weight'] ?? 0);
            $totalAmt = (float)($row['total_amount'] ?? $row['total_item_amount'] ?? 0);
            if ($itemId <= 0 && $grWt <= 0 && $totalAmt <= 0) {
                continue;
            }
            if ($itemId <= 0) {
                throw new \Exception('Each purchase item row must have a valid Item selected.');
            }

            $itemLookup->execute(['id' => $itemId]);
            $itemInfo = $itemLookup->fetch(PDO::FETCH_ASSOC);
            if (!$itemInfo) {
                throw new \Exception("Invalid purchase item ID: {$itemId}");
            }

            $lessWt = max(0.0, (float)($row['less_weight'] ?? 0));
            $tunch = max(0.0, min(100.0, (float)($row['tunch'] ?? $row['purity_touch'] ?? 0)));
            $wastage = max(0.0, (float)($row['wastage'] ?? $row['wastage_percent'] ?? 0));
            $rate = max(0.0, (float)($row['rate'] ?? $row['metal_rate_per_gram'] ?? 0));
            $pieces = max(0, (int)($row['pieces'] ?? $row['pc'] ?? 0));
            $labourRate = max(0.0, (float)($row['labour'] ?? $row['labour_rate'] ?? 0));
            $labourOn = strtoupper(trim((string)($row['labour_on'] ?? 'PER_GRAM_NET'))) ?: 'PER_GRAM_NET';
            $otherAmt = max(0.0, (float)($row['other_amount'] ?? $row['other'] ?? 0));
            $diaWt = max(0.0, (float)($row['diamond_weight'] ?? $row['dia_wt'] ?? 0));
            $stnWt = max(0.0, (float)($row['stone_weight'] ?? $row['stn_wt'] ?? 0));

            $isWeightBasedLabour = in_array($labourOn, ['PER_GRAM_NET', 'NET_WT', 'PER_GRAM_GROSS', 'GROSS_WT', 'PER_GRAM_FINE', 'FINE_WT'], true);
            $effectiveLabourRate = $isWeightBasedLabour ? ($labourRate / 1000.0) : $labourRate;
            $calc = CalculationService::calculateItemValues($grWt, $lessWt, $tunch, $wastage, $rate / 1000.0, $effectiveLabourRate, $labourOn, 0.0, $pieces);
            $fineWt = isset($row['fine_weight']) && (float)$row['fine_weight'] > 0
                ? round((float)$row['fine_weight'], 3)
                : $calc['fine_weight'];
            $finalTotal = isset($row['total_amount']) && (float)$row['total_amount'] > 0
                ? round((float)$row['total_amount'], 2)
                : round($calc['total_item_amount'] + $otherAmt, 2);

            $metalType = strtoupper(trim((string)($itemInfo['metal_type'] ?? '')));
            if ($metalType === '') {
                $metalType = str_contains(strtoupper($itemInfo['name']), 'GOLD') ? 'GOLD' : 'SILVER';
            }

            $insStmt->execute([
                'vid'         => $voucherId,
                'item_type'   => substr(trim((string)($row['type'] ?? $row['item_type'] ?? 'ORNAMENT')), 0, 30),
                'item_id'     => $itemId,
                'stamp_id'    => $defaultStampId,
                'metal_type'  => $metalType,
                'desc'        => $itemInfo['name'],
                'remarks'     => substr(trim((string)($row['remarks'] ?? '')), 0, 255) ?: null,
                'pieces'      => $pieces,
                'gr_wt'       => round($grWt, 3),
                'less_wt'     => round($lessWt, 3),
                'net_wt'      => $calc['net_weight'],
                'unit_code'   => substr(strtoupper(trim((string)($row['unit'] ?? $row['unit_code'] ?? 'GMS'))), 0, 20),
                'tunch'       => round($tunch, 2),
                'wastage'     => round($wastage, 2),
                'fine_wt'     => $fineWt,
                'rate'        => round($rate, 2),
                'dia_wt'      => round($diaWt, 3),
                'stn_wt'      => round($stnWt, 3),
                'metal_amt'   => $calc['metal_amount'],
                'labour_rate' => round($labourRate, 2),
                'labour_amt'  => $calc['labour_amount'],
                'labour_on'   => $labourOn,
                'other_amt'   => round($otherAmt, 2),
                'total_amt'   => $finalTotal,
            ]);
        }
    }

    /**
     * Save Payment Splits against a voucher without duplicates and sync paid/outstanding amounts.
     */
    /**
     * Gold / Fine from the Final Amount / Adjust popup. Informational only: no postings.
     * Requires db/migrate_purchase_final_gold_fine.sql.
     */
    private static function saveFinalWeights(PDO $db, int $voucherId, array $data): void {
        if (!array_key_exists('final_gold', $data) && !array_key_exists('final_fine', $data) && !array_key_exists('final_cash_paid', $data)) return;

        $gold = round((float)($data['final_gold'] ?? 0), 3);
        $fine = round((float)($data['final_fine'] ?? 0), 3);
        $cashPaid = round((float)($data['final_cash_paid'] ?? 0), 2);

        if (!$db->query("SHOW COLUMNS FROM vouchers LIKE 'final_fine'")->fetch()) {
            // Keep ordinary saves working before the migration, but never drop entered values silently.
            if ($gold == 0.0 && $fine == 0.0) return;
            throw new \Exception('Run db/migrate_purchase_final_gold_fine.sql to save Gold and Fine.');
        }

        $hasCashCol = (bool)$db->query("SHOW COLUMNS FROM vouchers LIKE 'final_cash_paid'")->fetch();
        if ($hasCashCol) {
            $db->prepare("UPDATE vouchers SET final_gold = :gold, final_fine = :fine, final_cash_paid = :cash WHERE id = :id")
               ->execute(['gold' => $gold, 'fine' => $fine, 'cash' => $cashPaid, 'id' => $voucherId]);
        } else {
            $db->prepare("UPDATE vouchers SET final_gold = :gold, final_fine = :fine WHERE id = :id")
               ->execute(['gold' => $gold, 'fine' => $fine, 'id' => $voucherId]);
        }
    }

    private static function savePaymentEntries(PDO $db, int $voucherId, float $netAmount, array $payments, bool $isSale = false): void {
        $db->prepare("DELETE FROM payment_splits WHERE voucher_id = :vid")->execute(['vid' => $voucherId]);

        $insStmt = $db->prepare("
            INSERT INTO payment_splits (
                voucher_id, payment_mode, ledger_id, amount, metal_type,
                reference_no, batch_no, txn_type, narration, expiry_date, approval_code, bank_name,
                bank_chg_customer, bank_chg_customer_type, bank_chg, bank_chg_type, rate, tunch, fine_weight
            ) VALUES (
                :vid, :pmode, :lid, :amt, :mtype,
                :ref, :batch, :ttype, :narr, :exp, :app_code, :bank,
                :bcc, :bcct, :bc, :bct, :rate, :tunch, :fine
            )
        ");

        $totalPaid = 0.0;
        $firstMode = null;

        foreach ($payments as $p) {
            $amt = (float)($p['amount'] ?? 0);
            if ($amt <= 0) continue;

            $mode = strtoupper(trim((string)($p['payment_mode'] ?? 'CASH')));
            if (!in_array($mode, ['CASH', 'CARD', 'CHEQUE', 'OTHER', 'UPI', 'OG', 'ONLINE', 'BANK_TRANSFER', 'POS_CARD', 'OLD_METAL_EXCHANGE'], true)) {
                $mode = 'CASH';
            }
            if ($firstMode === null) $firstMode = $mode;

            $ledgerId = !empty($p['ledger_id']) ? (int)$p['ledger_id'] : null;
            $expDate = !empty($p['expiry_date']) ? trim((string)$p['expiry_date']) : null;
            $txnType = substr(strtoupper(trim((string)($p['txn_type'] ?? 'PAYMENT'))), 0, 30);

            $insStmt->execute([
                'vid'      => $voucherId,
                'pmode'    => $mode,
                'lid'      => $ledgerId,
                'amt'      => round($amt, 2),
                'mtype'    => strtoupper(trim((string)($p['metal_type'] ?? 'INR'))) ?: 'INR',
                'ref'      => substr(trim((string)($p['reference_no'] ?? '')), 0, 60) ?: null,
                'batch'    => substr(trim((string)($p['batch_no'] ?? '')), 0, 60) ?: null,
                'ttype'    => $txnType,
                'narr'     => substr(trim((string)($p['narration'] ?? '')), 0, 255) ?: null,
                'exp'      => $expDate ?: null,
                'app_code' => substr(trim((string)($p['approval_code'] ?? '')), 0, 60) ?: null,
                'bank'     => substr(trim((string)($p['bank_name'] ?? '')), 0, 80) ?: null,
                'bcc'      => round((float)($p['bank_chg_customer'] ?? 0), 3),
                'bcct'     => substr(trim((string)($p['bank_chg_customer_type'] ?? '')), 0, 10),
                'bc'       => round((float)($p['bank_chg'] ?? 0), 3),
                'bct'      => substr(trim((string)($p['bank_chg_type'] ?? '')), 0, 10),
                'rate'     => round((float)($p['rate'] ?? 0), 2),
                'tunch'    => round((float)($p['tunch'] ?? 0), 2),
                'fine'     => round((float)($p['fine_weight'] ?? 0), 3),
            ]);
            if (($txnType === 'RECEIPT') !== $isSale) {
                $totalPaid -= $amt;
            } else {
                $totalPaid += $amt;
            }
        }

        $totalPaid = round($totalPaid, 2);
        $outstanding = max(0.0, round($netAmount - $totalPaid, 2));
        $status = $totalPaid <= 0 ? 'UNPAID' : ($outstanding <= 0.01 ? 'PAID' : 'PARTIAL');

        if (!self::usesJwerpSchema($db)) {
            $db->prepare("
                UPDATE vouchers
                SET paid_amount = :paid,
                    outstanding_amount = :out,
                    payment_status = :pstatus,
                    payment_mode = COALESCE(:pmode, payment_mode)
                WHERE id = :id
            ")->execute([
                'paid'    => $totalPaid,
                'out'     => $outstanding,
                'pstatus' => $status,
                'pmode'   => $firstMode,
                'id'      => $voucherId,
            ]);
        }
    }

    /**
     * Metadata for Purchase Voucher UI (active units & configured payment modes).
     */
    public static function purchaseMeta(): void {
        $db = Database::getConnection();
        $units = $db->query("SELECT id, code, name FROM units WHERE is_active = 1 ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);

        $colType = $db->query("SHOW COLUMNS FROM payment_splits LIKE 'payment_mode'")->fetch(PDO::FETCH_ASSOC)['Type'] ?? '';
        $modes = [];
        if (preg_match("/^enum\((.*)\)$/i", $colType, $m)) {
            foreach (explode(',', $m[1]) as $val) {
                $modes[] = trim($val, " '\"");
            }
        }
        if (empty($modes)) {
            $modes = ['CASH', 'CARD', 'CHEQUE', 'UPI', 'ONLINE', 'BANK_TRANSFER', 'OTHER'];
        }

        echo json_encode([
            'success' => true,
            'units' => $units,
            'payment_modes' => $modes,
        ]);
    }

    /**
     * Save Purchase Voucher Adjustments (Adjust, Gold Bhav, Silver Bhav, Transfer, Balance Adjust, Commission) without duplicates.
     */
    private static function saveAdjustments(PDO $db, int $voucherId, array $adjustments): void {
        $db->prepare("DELETE FROM voucher_adjustments WHERE voucher_id = :vid")->execute(['vid' => $voucherId]);

        $ins = $db->prepare("
            INSERT INTO voucher_adjustments (
                voucher_id, adj_category, txn_side, account_id, related_account_name,
                weight, gold_weight, silver_weight, tunch, second_tunch, rate,
                comm_on, percentage, amount, narration
            ) VALUES (
                :vid, :cat, :side, :acc_id, :rel_acc,
                :wt, :gwt, :swt, :tunch, :stunch, :rate,
                :comm_on, :pct, :amt, :narr
            )
        ");

        $allowedCats = ['ADJUST', 'GOLD_BHAV', 'SILVER_BHAV', 'TRANSFER', 'BALANCE_ADJUST', 'COMMISSION', 'ADD', 'LESS', 'ROUND_OFF'];

        foreach ($adjustments as $a) {
            $cat = strtoupper(trim((string)($a['adj_category'] ?? '')));
            if (!in_array($cat, $allowedCats, true)) continue;

            $amt = round((float)($a['amount'] ?? 0), 2);
            $wt = round((float)($a['weight'] ?? 0), 3);
            $gwt = round((float)($a['gold_weight'] ?? 0), 3);
            $swt = round((float)($a['silver_weight'] ?? 0), 3);

            if ($amt == 0.0 && $wt == 0.0 && $gwt == 0.0 && $swt == 0.0) {
                continue;
            }

            $ins->execute([
                'vid'     => $voucherId,
                'cat'     => $cat,
                'side'    => substr(strtoupper(trim((string)($a['txn_side'] ?? ''))), 0, 20) ?: null,
                'acc_id'  => !empty($a['account_id']) ? (int)$a['account_id'] : null,
                'rel_acc' => substr(trim((string)($a['related_account_name'] ?? '')), 0, 150) ?: null,
                'wt'      => $wt,
                'gwt'     => $gwt,
                'swt'     => $swt,
                'tunch'   => round((float)($a['tunch'] ?? 0), 2),
                'stunch'  => round((float)($a['second_tunch'] ?? 0), 2),
                'rate'    => round((float)($a['rate'] ?? 0), 2),
                'comm_on' => substr(trim((string)($a['comm_on'] ?? '')), 0, 40) ?: null,
                'pct'     => round((float)($a['percentage'] ?? 0), 3),
                'amt'     => $amt,
                'narr'    => substr(trim((string)($a['narration'] ?? '')), 0, 255) ?: null,
            ]);
        }
    }
}
