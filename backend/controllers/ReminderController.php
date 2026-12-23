<?php
namespace Controllers;

use Config\Database;
use PDO;

class ReminderController {

    public const VALID_TYPES = [
        'ORDER_DUE_DATE',
        'REPAIR_DUE_DATE',
        'PDC',
        'DUE_PAYMENT',
        'KARIGAR_DUE_DATE',
        'GENERAL',
        'GIRVI',
        'KITTY',
    ];

    /**
     * Idempotent sync of active ERP transactions into reminders table.
     * Uses UNIQUE KEY (source_type, source_id, reminder_type) so refreshing never creates duplicates,
     * while preserving user-modified status, due_date, snoozed_until, is_flagged, and notes.
     */
    public static function syncFromErpModules(PDO $db): void {
        $upsertSql = "
            INSERT INTO reminders (
                reminder_type, source_type, source_id, party_id, title,
                party_name, phone, description, status, transaction_date, due_date,
                gold_wt, silver_wt, amount, created_at, updated_at
            ) VALUES (
                :rtype, :stype, :sid, :pid, :title,
                :pname, :phone, :descr, 'PENDING', :tdate, :ddate,
                :gold, :silver, :amt, NOW(), NOW()
            )
            ON DUPLICATE KEY UPDATE
                party_name = VALUES(party_name),
                phone = COALESCE(NULLIF(VALUES(phone), ''), phone),
                gold_wt = VALUES(gold_wt),
                silver_wt = VALUES(silver_wt),
                amount = VALUES(amount)
        ";
        $upsert = $db->prepare($upsertSql);

        $runBatch = function (array $rows) use ($upsert) {
            foreach ($rows as $r) {
                $upsert->execute([
                    'rtype'  => $r['reminder_type'],
                    'stype'  => $r['source_type'],
                    'sid'    => (int)$r['source_id'],
                    'pid'    => !empty($r['party_id']) ? (int)$r['party_id'] : null,
                    'title'  => $r['title'] ?? null,
                    'pname'  => trim((string)($r['party_name'] ?? '')) ?: '—',
                    'phone'  => $r['phone'] ?? null,
                    'descr'  => substr(trim((string)($r['description'] ?? '')), 0, 255),
                    'tdate'  => $r['transaction_date'] ?: date('Y-m-d'),
                    'ddate'  => $r['due_date'] ?: date('Y-m-d'),
                    'gold'   => round((float)($r['gold_wt'] ?? 0), 3),
                    'silver' => round((float)($r['silver_wt'] ?? 0), 3),
                    'amt'    => round((float)($r['amount'] ?? 0), 2),
                ]);
            }
        };

        // 1. Order Due Date (sale_register with register_type = 'ORDER')
        $orders = $db->query("
            SELECT sr.id AS source_id, 'ORDER_DUE_DATE' AS reminder_type, 'SALE_REGISTER' AS source_type,
                   NULL AS party_id, CONCAT('Order #', sr.voucher_no) AS title,
                   sr.party_name, COALESCE(c.Mobile, a.mobile, '') AS phone,
                   CONCAT('Order ', sr.voucher_no, ' - ', COALESCE(sr.particular, '')) AS description,
                   sr.voucher_date AS transaction_date,
                   DATE_ADD(sr.voucher_date, INTERVAL 7 DAY) AS due_date,
                   sr.gold_weight AS gold_wt, sr.silver_weight AS silver_wt,
                   GREATEST(sr.outstanding_amount, sr.amount) AS amount
            FROM sale_register sr
            LEFT JOIN accounts a ON a.name = sr.party_name
            LEFT JOIN customer c ON c.Name = sr.party_name
            WHERE sr.register_type = 'ORDER' AND sr.deleted_at IS NULL
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($orders);

        // 2. Repair Due Date (job_cards or sale_register mentioning repair)
        $kCols = $db->query('SHOW COLUMNS FROM karigars')->fetchAll(PDO::FETCH_COLUMN);
        $kNameCol = in_array('karigar_name', $kCols, true) ? 'k.karigar_name' : 'k.name';
        $repairs = $db->query("
            SELECT jc.id AS source_id, 'REPAIR_DUE_DATE' AS reminder_type, 'JOB_CARD_REPAIR' AS source_type,
                   jc.karigar_id AS party_id, CONCAT('Repair Job #', jc.job_no) AS title,
                   {$kNameCol} AS party_name, k.mobile AS phone,
                   CONCAT('Repair Job #', jc.job_no, ' ', COALESCE(jc.notes, '')) AS description,
                   jc.issue_date AS transaction_date,
                   COALESCE(jc.due_date, DATE_ADD(jc.issue_date, INTERVAL 5 DAY)) AS due_date,
                   0 AS gold_wt, jc.issued_fine_wt AS silver_wt, jc.labour_total_inr AS amount
            FROM job_cards jc
            JOIN karigars k ON k.id = jc.karigar_id
            WHERE jc.status IN ('ISSUED', 'IN_PROGRESS') AND LOWER(COALESCE(jc.notes, '')) LIKE '%repair%'
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($repairs);

        // 3. PDC (vouchers with is_pdc = 1)
        $vCols = $db->query('SHOW COLUMNS FROM vouchers')->fetchAll(PDO::FETCH_COLUMN);
        if (in_array('is_pdc', $vCols, true) && in_array('deleted_at', $vCols, true)) {
            $pdcs = $db->query("
                SELECT v.id AS source_id, 'PDC' AS reminder_type, 'VOUCHER_PDC' AS source_type,
                       v.account_id AS party_id, CONCAT('PDC ', COALESCE(v.series,''), '/', v.voucher_no) AS title,
                       COALESCE(a.name, 'Party') AS party_name, COALESCE(a.mobile, '') AS phone,
                       CONCAT('PDC ', v.voucher_type, ' #', COALESCE(v.series,''), '/', v.voucher_no, ' ', COALESCE(v.narration,'')) AS description,
                       v.voucher_date AS transaction_date, v.voucher_date AS due_date,
                       0 AS gold_wt, 0 AS silver_wt, v.net_amount AS amount
                FROM vouchers v
                LEFT JOIN accounts a ON a.id = v.account_id
                WHERE v.is_pdc = 1 AND v.deleted_at IS NULL AND v.status != 'CANCELLED'
            ")->fetchAll(PDO::FETCH_ASSOC);
            $runBatch($pdcs);
        }

        // 4. Due Payment (sale_register + purchase_register + vouchers with outstanding_amount > 0)
        $saleDue = $db->query("
            SELECT sr.id AS source_id, 'DUE_PAYMENT' AS reminder_type, 'SALE_REGISTER_DUE' AS source_type,
                   NULL AS party_id, CONCAT('Sale Due #', sr.voucher_no) AS title,
                   sr.party_name, COALESCE(c.Mobile, a.mobile, '') AS phone,
                   CONCAT('Sale Due: ', sr.voucher_no, ' - ', COALESCE(sr.particular, '')) AS description,
                   sr.voucher_date AS transaction_date, sr.voucher_date AS due_date,
                   sr.gold_weight AS gold_wt, sr.silver_weight AS silver_wt, sr.outstanding_amount AS amount
            FROM sale_register sr
            LEFT JOIN accounts a ON a.name = sr.party_name
            LEFT JOIN customer c ON c.Name = sr.party_name
            WHERE sr.outstanding_amount > 0 AND sr.deleted_at IS NULL
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($saleDue);

        $purchaseDue = $db->query("
            SELECT pr.id AS source_id, 'DUE_PAYMENT' AS reminder_type, 'PURCHASE_REGISTER_DUE' AS source_type,
                   NULL AS party_id, CONCAT('Purchase Due #', pr.voucher_no) AS title,
                   pr.party_name, COALESCE(a.mobile, '') AS phone,
                   CONCAT('Purchase Payable: ', pr.voucher_no, ' - ', COALESCE(pr.particular, '')) AS description,
                   pr.voucher_date AS transaction_date, pr.voucher_date AS due_date,
                   pr.gold_weight AS gold_wt, pr.silver_weight AS silver_wt, pr.outstanding_amount AS amount
            FROM purchase_register pr
            LEFT JOIN accounts a ON a.name = pr.party_name
            WHERE pr.outstanding_amount > 0 AND pr.deleted_at IS NULL AND pr.is_cancelled = 0
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($purchaseDue);

        if (in_array('outstanding_amount', $vCols, true) && in_array('deleted_at', $vCols, true)) {
            $voucherDue = $db->query("
                SELECT v.id AS source_id, 'DUE_PAYMENT' AS reminder_type, 'VOUCHER_DUE' AS source_type,
                       v.account_id AS party_id, CONCAT(v.voucher_type, ' Due #', v.voucher_no) AS title,
                       COALESCE(a.name, 'Party') AS party_name, COALESCE(a.mobile, '') AS phone,
                       CONCAT(v.voucher_type, ' ', COALESCE(v.series,''), '/', v.voucher_no, ' Due') AS description,
                       v.voucher_date AS transaction_date, v.voucher_date AS due_date,
                       0 AS gold_wt, 0 AS silver_wt, v.outstanding_amount AS amount
                FROM vouchers v
                LEFT JOIN accounts a ON a.id = v.account_id
                WHERE v.outstanding_amount > 0 AND v.deleted_at IS NULL AND v.status != 'CANCELLED'
            ")->fetchAll(PDO::FETCH_ASSOC);
            $runBatch($voucherDue);
        }

        // 4b. Party Balances (daily_balance with non-zero gold/silver/amount)
        $dailyBalDue = $db->query("
            SELECT db.id AS source_id, 'DUE_PAYMENT' AS reminder_type, 'DAILY_BALANCE' AS source_type,
                   db.party_id AS party_id, 'Balance' AS title,
                   db.account_name AS party_name,
                   COALESCE(NULLIF(db.mobile, ''), NULLIF(db.phone, ''), '') AS phone,
                   '' AS description,
                   COALESCE(db.balance_date, CURDATE()) AS transaction_date,
                   COALESCE(db.payment_date, db.balance_date, CURDATE()) AS due_date,
                   db.gold_fine AS gold_wt, db.silver_fine AS silver_wt, db.amount AS amount
            FROM daily_balance db
            WHERE (db.amount != 0 OR db.gold_fine != 0 OR db.silver_fine != 0)
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($dailyBalDue);

        // 5. Karigar Due Date (job_cards + karigar_issues)
        $karigarJobs = $db->query("
            SELECT jc.id AS source_id, 'KARIGAR_DUE_DATE' AS reminder_type, 'JOB_CARD' AS source_type,
                   jc.karigar_id AS party_id, CONCAT('Karigar Job #', jc.job_no) AS title,
                   {$kNameCol} AS party_name, k.mobile AS phone,
                   CONCAT('Job #', jc.job_no, ' (', COALESCE(jc.design_code, 'Item'), ')') AS description,
                   jc.issue_date AS transaction_date,
                   COALESCE(jc.due_date, DATE_ADD(jc.issue_date, INTERVAL 7 DAY)) AS due_date,
                   0 AS gold_wt, jc.issued_fine_wt AS silver_wt, jc.labour_total_inr AS amount
            FROM job_cards jc
            JOIN karigars k ON k.id = jc.karigar_id
            WHERE jc.status IN ('ISSUED', 'IN_PROGRESS')
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($karigarJobs);

        $karigarIssues = $db->query("
            SELECT ki.id AS source_id, 'KARIGAR_DUE_DATE' AS reminder_type, 'KARIGAR_ISSUE' AS source_type,
                   ki.karigar_id AS party_id, CONCAT('Karigar Issue ', ki.voucher_no) AS title,
                   ki.karigar_name AS party_name, COALESCE(k.mobile, '') AS phone,
                   CONCAT('Issue ', ki.voucher_no, COALESCE(CONCAT(' - ', ki.lot_no), '')) AS description,
                   ki.issue_date AS transaction_date,
                   DATE_ADD(ki.issue_date, INTERVAL 7 DAY) AS due_date,
                   ki.total_gold_fine AS gold_wt, ki.total_silver_fine AS silver_wt, ki.total_amount AS amount
            FROM karigar_issues ki
            LEFT JOIN karigars k ON k.id = ki.karigar_id
            WHERE ki.status IN ('OPEN', 'PARTIAL') AND ki.deleted_at IS NULL
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($karigarIssues);

        // 6. Girvi (girvi_loans ACTIVE)
        $girvis = $db->query("
            SELECT gl.id AS source_id, 'GIRVI' AS reminder_type, 'GIRVI_LOAN' AS source_type,
                   gl.customer_id AS party_id, CONCAT('Girvi Loan #', gl.loan_no) AS title,
                   COALESCE(a.name, CONCAT('Customer #', gl.customer_id)) AS party_name, COALESCE(a.mobile, '') AS phone,
                   CONCAT('Girvi #', gl.loan_no, ' - ', gl.ornaments_description) AS description,
                   gl.loan_date AS transaction_date,
                   DATE_ADD(gl.loan_date, INTERVAL 30 DAY) AS due_date,
                   IF(gl.metal_type = 'GOLD', gl.pledged_net_wt, 0) AS gold_wt,
                   IF(gl.metal_type = 'SILVER', gl.pledged_net_wt, 0) AS silver_wt,
                   gl.principal_amount AS amount
            FROM girvi_loans gl
            LEFT JOIN accounts a ON a.id = gl.customer_id
            WHERE gl.status = 'ACTIVE'
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($girvis);

        // 7. Kitty (kitty_accounts RUNNING)
        $kitties = $db->query("
            SELECT ka.id AS source_id, 'KITTY' AS reminder_type, 'KITTY_ACCOUNT' AS source_type,
                   ka.customer_id AS party_id, CONCAT('Kitty ', ka.membership_no) AS title,
                   COALESCE(a.name, CONCAT('Member #', ka.customer_id)) AS party_name, COALESCE(a.mobile, '') AS phone,
                   CONCAT('Kitty ', ka.membership_no, ' (Paid: ', ka.installments_paid, ')') AS description,
                   ka.start_date AS transaction_date, ka.maturity_date AS due_date,
                   0 AS gold_wt, 0 AS silver_wt, ka.total_amount_paid AS amount
            FROM kitty_accounts ka
            LEFT JOIN accounts a ON a.id = ka.customer_id
            WHERE ka.status = 'RUNNING'
        ")->fetchAll(PDO::FETCH_ASSOC);
        $runBatch($kitties);
    }

    public static function list(): void {
        $db = Database::getConnection();
        self::syncFromErpModules($db);

        $category = strtoupper(trim($_GET['category'] ?? 'ALL'));
        $fromDate = trim($_GET['from_date'] ?? '');
        $toDate = trim($_GET['to_date'] ?? '');
        $dueFilter = strtoupper(trim($_GET['due_filter'] ?? 'ALL'));
        $statusFilter = strtoupper(trim($_GET['status'] ?? 'ALL'));
        $search = trim($_GET['search'] ?? '');
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = max(1, min(200, (int)($_GET['limit'] ?? 25)));
        $offset = ($page - 1) * $limit;

        $where = ['r.deleted_at IS NULL'];
        $params = [];

        if ($category === 'SELECTED') {
            $where[] = 'r.is_flagged = 1';
        } elseif ($category !== '' && $category !== 'ALL' && in_array($category, self::VALID_TYPES, true)) {
            $where[] = 'r.reminder_type = :cat';
            $params['cat'] = $category;
        }

        if ($fromDate !== '') {
            $where[] = 'r.due_date >= :from_date';
            $params['from_date'] = $fromDate;
        }
        if ($toDate !== '') {
            $where[] = 'r.due_date <= :to_date';
            $params['to_date'] = $toDate;
        }

        if ($statusFilter !== '' && $statusFilter !== 'ALL') {
            $where[] = 'r.status = :st';
            $params['st'] = $statusFilter;
        }

        if ($dueFilter === 'OVERDUE') {
            $where[] = "r.due_date < CURDATE() AND r.status != 'COMPLETED'";
        } elseif ($dueFilter === 'DUE_TODAY') {
            $where[] = "r.due_date = CURDATE() AND r.status != 'COMPLETED'";
        } elseif ($dueFilter === 'UPCOMING') {
            $where[] = "r.due_date > CURDATE() AND r.status != 'COMPLETED'";
        }

        if ($search !== '') {
            $where[] = '(r.party_name LIKE :s1 OR r.phone LIKE :s2 OR r.description LIKE :s3 OR COALESCE(r.title, \'\') LIKE :s4)';
            $q = '%' . $search . '%';
            $params['s1'] = $q;
            $params['s2'] = $q;
            $params['s3'] = $q;
            $params['s4'] = $q;
        }

        $allowedSort = [
            'due_date'         => 'r.due_date',
            'transaction_date' => 'r.transaction_date',
            'party_name'       => 'r.party_name',
            'reminder_type'    => 'r.reminder_type',
            'amount'           => 'r.amount',
            'over_days'        => 'over_days',
            'status'           => 'r.status',
        ];
        $sortBy = $allowedSort[$_GET['sort_by'] ?? 'due_date'] ?? 'r.due_date';
        $sortOrder = strtoupper($_GET['sort_order'] ?? 'ASC') === 'DESC' ? 'DESC' : 'ASC';

        $whereSql = implode(' AND ', $where);

        $countStmt = $db->prepare("SELECT COUNT(*) FROM reminders r WHERE {$whereSql}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $sql = "
            SELECT r.*,
                   DATEDIFF(CURDATE(), COALESCE(r.snoozed_until, r.due_date)) AS over_days,
                   CASE
                     WHEN r.status = 'COMPLETED' THEN 'COMPLETED'
                     WHEN COALESCE(r.snoozed_until, r.due_date) < CURDATE() THEN 'OVERDUE'
                     WHEN COALESCE(r.snoozed_until, r.due_date) = CURDATE() THEN 'DUE_TODAY'
                     ELSE 'UPCOMING'
                   END AS urgency
            FROM reminders r
            WHERE {$whereSql}
            ORDER BY {$sortBy} {$sortOrder}, r.id DESC
            LIMIT :limit OFFSET :offset
        ";
        $stmt = $db->prepare($sql);
        foreach ($params as $k => $v) $stmt->bindValue(':' . $k, $v);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Category counts (active/pending + all)
        $catRows = $db->query("
            SELECT reminder_type, COUNT(*) AS cnt
            FROM reminders
            WHERE deleted_at IS NULL
            GROUP BY reminder_type
        ")->fetchAll(PDO::FETCH_ASSOC);
        $counts = ['ALL' => 0, 'SELECTED' => 0];
        foreach (self::VALID_TYPES as $t) $counts[$t] = 0;
        foreach ($catRows as $cr) {
            $counts[$cr['reminder_type']] = (int)$cr['cnt'];
            $counts['ALL'] += (int)$cr['cnt'];
        }
        $counts['SELECTED'] = (int)$db->query("SELECT COUNT(*) FROM reminders WHERE deleted_at IS NULL AND is_flagged = 1")->fetchColumn();

        $summaryRow = $db->query("
            SELECT
              SUM(CASE WHEN status != 'COMPLETED' AND COALESCE(snoozed_until, due_date) < CURDATE() THEN 1 ELSE 0 END) AS overdue_count,
              SUM(CASE WHEN status != 'COMPLETED' AND COALESCE(snoozed_until, due_date) = CURDATE() THEN 1 ELSE 0 END) AS due_today_count,
              SUM(CASE WHEN status != 'COMPLETED' AND COALESCE(snoozed_until, due_date) > CURDATE() THEN 1 ELSE 0 END) AS upcoming_count
            FROM reminders
            WHERE deleted_at IS NULL
        ")->fetch(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'data'    => $rows,
            'total'   => $total,
            'page'    => $page,
            'limit'   => $limit,
            'counts'  => $counts,
            'summary' => [
                'overdue_count'   => (int)($summaryRow['overdue_count'] ?? 0),
                'due_today_count' => (int)($summaryRow['due_today_count'] ?? 0),
                'upcoming_count'  => (int)($summaryRow['upcoming_count'] ?? 0),
            ],
        ]);
    }

    public static function dashboardSummary(): void {
        $db = Database::getConnection();
        self::syncFromErpModules($db);

        $rows = $db->query("
            SELECT r.*,
                   DATEDIFF(CURDATE(), COALESCE(r.snoozed_until, r.due_date)) AS over_days,
                   CASE
                     WHEN COALESCE(r.snoozed_until, r.due_date) < CURDATE() THEN 'OVERDUE'
                     WHEN COALESCE(r.snoozed_until, r.due_date) = CURDATE() THEN 'DUE_TODAY'
                     ELSE 'UPCOMING'
                   END AS urgency
            FROM reminders r
            WHERE r.deleted_at IS NULL
              AND r.status NOT IN ('COMPLETED', 'CANCELLED')
              AND COALESCE(r.snoozed_until, r.due_date) <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
            ORDER BY CASE WHEN COALESCE(r.snoozed_until, r.due_date) = CURDATE() THEN 0 ELSE 1 END,
                     COALESCE(r.snoozed_until, r.due_date) ASC,
                     r.is_flagged DESC,
                     r.id DESC
            LIMIT 50
        ")->fetchAll(PDO::FETCH_ASSOC);

        $counts = $db->query("
            SELECT
              SUM(CASE WHEN COALESCE(snoozed_until, due_date) < CURDATE() THEN 1 ELSE 0 END) AS overdue_count,
              SUM(CASE WHEN COALESCE(snoozed_until, due_date) = CURDATE() THEN 1 ELSE 0 END) AS due_today_count,
              SUM(CASE WHEN COALESCE(snoozed_until, due_date) > CURDATE() AND COALESCE(snoozed_until, due_date) <= DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS upcoming_count
            FROM reminders
            WHERE deleted_at IS NULL AND status NOT IN ('COMPLETED', 'CANCELLED')
        ")->fetch(PDO::FETCH_ASSOC);

        echo json_encode([
            'success'         => true,
            'overdue_count'   => (int)($counts['overdue_count'] ?? 0),
            'due_today_count' => (int)($counts['due_today_count'] ?? 0),
            'upcoming_count'  => (int)($counts['upcoming_count'] ?? 0),
            'reminders'       => $rows,
        ]);
    }

    public static function create(): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $type = strtoupper(trim((string)($data['reminder_type'] ?? 'GENERAL')));
        if (!in_array($type, self::VALID_TYPES, true)) $type = 'GENERAL';

        $dueDate = trim((string)($data['due_date'] ?? ''));
        $desc = trim((string)($data['description'] ?? ''));
        if ($dueDate === '' || $desc === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Due Date and Description are required.']);
            return;
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("
            INSERT INTO reminders (
                reminder_type, source_type, source_id, party_id, title,
                party_name, phone, description, status, transaction_date, due_date,
                gold_wt, silver_wt, amount, is_flagged, notes, created_at, updated_at
            ) VALUES (
                :rtype, 'MANUAL', NULL, :pid, :title,
                :pname, :phone, :descr, :st, :tdate, :ddate,
                :gold, :silver, :amt, :flagged, :notes, NOW(), NOW()
            )
        ");
        $stmt->execute([
            'rtype'   => $type,
            'pid'     => !empty($data['party_id']) ? (int)$data['party_id'] : null,
            'title'   => trim((string)($data['title'] ?? '')) ?: null,
            'pname'   => trim((string)($data['party_name'] ?? '')) ?: 'General',
            'phone'   => trim((string)($data['phone'] ?? '')) ?: null,
            'descr'   => substr($desc, 0, 255),
            'st'      => in_array(strtoupper((string)($data['status'] ?? 'PENDING')), ['PENDING','COMPLETED','SNOOZED'], true) ? strtoupper((string)$data['status']) : 'PENDING',
            'tdate'   => !empty($data['transaction_date']) ? $data['transaction_date'] : date('Y-m-d'),
            'ddate'   => $dueDate,
            'gold'    => round((float)($data['gold_wt'] ?? 0), 3),
            'silver'  => round((float)($data['silver_wt'] ?? 0), 3),
            'amt'     => round((float)($data['amount'] ?? 0), 2),
            'flagged' => !empty($data['is_flagged']) ? 1 : 0,
            'notes'   => trim((string)($data['notes'] ?? '')) ?: null,
        ]);

        echo json_encode(['success' => true, 'message' => 'Reminder created successfully.', 'id' => (int)$db->lastInsertId()]);
    }

    public static function update(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }

        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $db = Database::getConnection();
        $cur = $db->prepare("SELECT * FROM reminders WHERE id = :id AND deleted_at IS NULL");
        $cur->execute(['id' => $id]);
        $existing = $cur->fetch(PDO::FETCH_ASSOC);
        if (!$existing) { http_response_code(404); echo json_encode(['success' => false, 'message' => 'Reminder not found']); return; }

        $type = strtoupper(trim((string)($data['reminder_type'] ?? $existing['reminder_type'])));
        if (!in_array($type, self::VALID_TYPES, true)) $type = $existing['reminder_type'];
        $dueDate = trim((string)($data['due_date'] ?? $existing['due_date']));
        $desc = trim((string)($data['description'] ?? $existing['description']));
        if ($dueDate === '' || $desc === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Due Date and Description are required.']);
            return;
        }

        $db->prepare("
            UPDATE reminders SET
                reminder_type = :rtype, title = :title, party_name = :pname, phone = :phone,
                description = :descr, status = :st, transaction_date = :tdate, due_date = :ddate,
                gold_wt = :gold, silver_wt = :silver, amount = :amt, is_flagged = :flagged, notes = :notes,
                updated_at = NOW()
            WHERE id = :id
        ")->execute([
            'rtype'   => $type,
            'title'   => array_key_exists('title', $data) ? (trim((string)$data['title']) ?: null) : $existing['title'],
            'pname'   => trim((string)($data['party_name'] ?? $existing['party_name'])) ?: 'General',
            'phone'   => array_key_exists('phone', $data) ? (trim((string)$data['phone']) ?: null) : $existing['phone'],
            'descr'   => substr($desc, 0, 255),
            'st'      => strtoupper((string)($data['status'] ?? $existing['status'])),
            'tdate'   => $data['transaction_date'] ?? $existing['transaction_date'],
            'ddate'   => $dueDate,
            'gold'    => round((float)($data['gold_wt'] ?? $existing['gold_wt']), 3),
            'silver'  => round((float)($data['silver_wt'] ?? $existing['silver_wt']), 3),
            'amt'     => round((float)($data['amount'] ?? $existing['amount']), 2),
            'flagged' => isset($data['is_flagged']) ? (!empty($data['is_flagged']) ? 1 : 0) : (int)$existing['is_flagged'],
            'notes'   => array_key_exists('notes', $data) ? (trim((string)$data['notes']) ?: null) : $existing['notes'],
            'id'      => $id,
        ]);

        echo json_encode(['success' => true, 'message' => 'Reminder updated successfully.']);
    }

    public static function complete(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $db = Database::getConnection();
        $db->prepare("UPDATE reminders SET status = 'COMPLETED', updated_at = NOW() WHERE id = :id")->execute(['id' => $id]);
        echo json_encode(['success' => true, 'message' => 'Reminder marked as completed.']);
    }

    public static function snooze(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $snoozeDate = trim((string)($data['snoozed_until'] ?? ''));
        if ($snoozeDate === '') {
            $days = max(1, (int)($data['days'] ?? 3));
            $snoozeDate = date('Y-m-d', strtotime("+{$days} days"));
        }
        $db = Database::getConnection();
        $db->prepare("UPDATE reminders SET status = 'SNOOZED', snoozed_until = :sdate, updated_at = NOW() WHERE id = :id")
           ->execute(['sdate' => $snoozeDate, 'id' => $id]);
        echo json_encode(['success' => true, 'message' => "Reminder snoozed until {$snoozeDate}.", 'snoozed_until' => $snoozeDate]);
    }

    public static function toggleFlag(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $db = Database::getConnection();
        $db->prepare("UPDATE reminders SET is_flagged = IF(is_flagged = 1, 0, 1), updated_at = NOW() WHERE id = :id")
           ->execute(['id' => $id]);
        $val = (int)$db->query("SELECT is_flagged FROM reminders WHERE id = {$id}")->fetchColumn();
        echo json_encode(['success' => true, 'is_flagged' => $val]);
    }

    public static function updateDueDate(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $dueDate = trim((string)($data['due_date'] ?? ''));
        if ($dueDate === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'Valid due_date is required.']);
            return;
        }
        $db = Database::getConnection();
        $cur = $db->prepare("SELECT source_type, source_id FROM reminders WHERE id = :id LIMIT 1");
        $cur->execute(['id' => $id]);
        $row = $cur->fetch(PDO::FETCH_ASSOC);
        if (!$row) { http_response_code(404); echo json_encode(['success' => false, 'message' => 'Reminder not found']); return; }

        $db->prepare("UPDATE reminders SET due_date = :ddate, snoozed_until = NULL, updated_at = NOW() WHERE id = :id")
           ->execute(['ddate' => $dueDate, 'id' => $id]);

        // Propagate to source table where native due_date/maturity_date exists
        if (($row['source_type'] === 'JOB_CARD' || $row['source_type'] === 'JOB_CARD_REPAIR') && !empty($row['source_id'])) {
            $db->prepare("UPDATE job_cards SET due_date = :ddate WHERE id = :sid")
               ->execute(['ddate' => $dueDate, 'sid' => (int)$row['source_id']]);
        } elseif ($row['source_type'] === 'KITTY_ACCOUNT' && !empty($row['source_id'])) {
            $db->prepare("UPDATE kitty_accounts SET maturity_date = :ddate WHERE id = :sid")
               ->execute(['ddate' => $dueDate, 'sid' => (int)$row['source_id']]);
        } elseif ($row['source_type'] === 'DAILY_BALANCE' && !empty($row['source_id'])) {
            $db->prepare("UPDATE daily_balance SET payment_date = :ddate WHERE id = :sid")
               ->execute(['ddate' => $dueDate, 'sid' => (int)$row['source_id']]);
        }

        echo json_encode(['success' => true, 'message' => 'Due date updated successfully.', 'due_date' => $dueDate]);
    }

    public static function delete(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $db = Database::getConnection();
        $db->prepare("UPDATE reminders SET deleted_at = NOW(), status = 'CANCELLED' WHERE id = :id")->execute(['id' => $id]);
        echo json_encode(['success' => true, 'message' => 'Reminder deleted.']);
    }
}
