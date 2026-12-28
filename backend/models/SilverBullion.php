<?php
namespace Models;

use Config\Database;
use PDO;
use Exception;

class SilverBullion {
    private static array $sortableColumns = [
        'id'               => 'b.id',
        'date_cr'          => 'b.date_cr',
        'date_dr'          => 'b.date_dr',
        'transaction_date' => 'COALESCE(b.date_cr, b.date_dr, b.created_at)',
        'voucher_no'       => 'COALESCE(b.vou_no_cr, b.vou_no_dr)',
        'party_name'       => 'COALESCE(b.ac_name_cr, b.ac_name_dr)',
        'fine_weight'      => 'b.fine_cr',
        'silver_rate'      => 'b.p_rate_cr',
        'amount'           => 'b.amount_cr',
        'fine_weight_dr'   => 'b.fine_dr',
        'silver_rate_dr'   => 'b.s_rate_dr',
        'amount_dr'        => 'b.amount_dr',
        'created_at'       => 'b.created_at',
    ];

    public static function buildWhere(array $filters): array {
        $where = ['1=1'];
        $params = [];

        if (!empty($filters['search'])) {
            $s = '%' . trim($filters['search']) . '%';
            $where[] = '(b.ac_name_cr LIKE :s1 OR b.ac_name_dr LIKE :s2 OR b.vou_no_cr LIKE :s3 OR b.vou_no_dr LIKE :s4 OR b.remarks LIKE :s5)';
            $params['s1'] = $s;
            $params['s2'] = $s;
            $params['s3'] = $s;
            $params['s4'] = $s;
            $params['s5'] = $s;
        }

        $fromDate = self::normalizeDate($filters['from_date'] ?? null);
        if (!empty($fromDate)) {
            $where[] = '(b.date_cr >= :f_from1 OR b.date_dr >= :f_from2 OR (b.date_cr IS NULL AND b.date_dr IS NULL AND DATE(b.created_at) >= :f_from3))';
            $params['f_from1'] = $fromDate;
            $params['f_from2'] = $fromDate;
            $params['f_from3'] = $fromDate;
        }

        $toDate = self::normalizeDate($filters['to_date'] ?? null);
        if (!empty($toDate)) {
            $where[] = '(b.date_cr <= :f_to1 OR b.date_dr <= :f_to2 OR (b.date_cr IS NULL AND b.date_dr IS NULL AND DATE(b.created_at) <= :f_to3))';
            $params['f_to1'] = $toDate;
            $params['f_to2'] = $toDate;
            $params['f_to3'] = $toDate;
        }

        if (!empty($filters['account_group_name']) && $filters['account_group_name'] !== 'all' && $filters['account_group_name'] !== 'ALL') {
            $where[] = 'b.account_group_name = :f_grp';
            $params['f_grp'] = trim($filters['account_group_name']);
        }

        if (!empty($filters['party_name']) && $filters['party_name'] !== 'all' && $filters['party_name'] !== 'ALL') {
            $where[] = '(b.ac_name_cr = :f_party1 OR b.ac_name_dr = :f_party2)';
            $params['f_party1'] = trim($filters['party_name']);
            $params['f_party2'] = trim($filters['party_name']);
        }

        if (!empty($filters['account_city']) && $filters['account_city'] !== 'all' && $filters['account_city'] !== 'ALL') {
            $where[] = 'b.account_city = :f_city';
            $params['f_city'] = trim($filters['account_city']);
        }

        if (!empty($filters['user_name']) && $filters['user_name'] !== 'all' && $filters['user_name'] !== 'ALL') {
            $where[] = 'b.user_name = :f_user';
            $params['f_user'] = trim($filters['user_name']);
        }

        if (!empty($filters['salesman_name']) && $filters['salesman_name'] !== 'all' && $filters['salesman_name'] !== 'ALL') {
            $where[] = 'b.salesman_name = :f_sman';
            $params['f_sman'] = trim($filters['salesman_name']);
        }

        if (!empty($filters['agent_name']) && $filters['agent_name'] !== 'all' && $filters['agent_name'] !== 'ALL') {
            $where[] = 'b.agent_name = :f_agent';
            $params['f_agent'] = trim($filters['agent_name']);
        }

        if (isset($filters['bhav']) && $filters['bhav'] !== '' && $filters['bhav'] !== null && $filters['bhav'] !== false && $filters['bhav'] !== 'all') {
            if ((int)$filters['bhav'] === 1) {
                $where[] = 'b.bhav = 1';
            }
        }

        if (isset($filters['wo_sale']) && $filters['wo_sale'] !== '' && $filters['wo_sale'] !== null && $filters['wo_sale'] !== false && $filters['wo_sale'] !== 'all') {
            if ((int)$filters['wo_sale'] === 1) {
                $where[] = 'b.wo_sale = 0';
            }
        }

        if (isset($filters['exclude_rate_book']) && $filters['exclude_rate_book'] !== '' && $filters['exclude_rate_book'] !== null && $filters['exclude_rate_book'] !== false && $filters['exclude_rate_book'] !== 'all') {
            if ((int)$filters['exclude_rate_book'] === 1) {
                $where[] = 'b.exclude_rate_book = 0';
            }
        }

        return [implode(' AND ', $where), $params];
    }

    /**
     * Fetch combined Silver Bullion entries from manual `silver_bullion` rows
     * plus live Silver `vouchers` (`voucher_items` & `voucher_adjustments`).
     */
    private static function fetchCombinedEntries(PDO $db, array $filters): array {
        $includeLabour = !empty($filters['including_labour']) && (int)$filters['including_labour'] === 1;
        $woSale = !empty($filters['wo_sale']) && (int)$filters['wo_sale'] === 1;
        $onlyBhav = !empty($filters['bhav']) && (int)$filters['bhav'] === 1;
        $exclRateBook = !empty($filters['exclude_rate_book']) && (int)$filters['exclude_rate_book'] === 1;

        // 1. Manual silver_bullion entries
        $manualRows = $db->query("SELECT b.* FROM silver_bullion b")->fetchAll(PDO::FETCH_ASSOC);
        $all = [];
        foreach ($manualRows as $row) {
            $fineCr = (float)($row['fine_cr'] ?? 0);
            $pRateCr = (float)($row['p_rate_cr'] ?? 0);
            $amountCr = (float)($row['amount_cr'] ?? 0);
            $fineDr = (float)($row['fine_dr'] ?? 0);
            $sRateDr = (float)($row['s_rate_dr'] ?? 0);
            $amountDr = (float)($row['amount_dr'] ?? 0);
            $dateCr = $row['date_cr'] ?? '';
            $dateDr = $row['date_dr'] ?? '';
            $vouCr = $row['vou_no_cr'] ?? '';
            $vouDr = $row['vou_no_dr'] ?? '';
            $acNameCr = $row['ac_name_cr'] ?? '';
            $acNameDr = $row['ac_name_dr'] ?? '';
            $isCr = $fineCr > 0 || $amountCr > 0 || !empty($acNameCr);
            $all[] = [
                'id'                 => (int)$row['id'],
                'source'             => 'MANUAL',
                'voucher_type'       => $isCr ? 'PURCHASE' : 'SALE',
                'date_cr'            => $dateCr,
                'vou_no_cr'          => $vouCr,
                'ac_name_cr'         => $acNameCr,
                'fine_cr'            => $fineCr,
                'p_rate_cr'          => $pRateCr,
                'amount_cr'          => $amountCr,
                'date_dr'            => $dateDr,
                'vou_no_dr'          => $vouDr,
                'ac_name_dr'         => $acNameDr,
                'fine_dr'            => $fineDr,
                's_rate_dr'          => $sRateDr,
                'amount_dr'          => $amountDr,
                'transaction_date'   => $dateCr ?: ($dateDr ?: substr($row['created_at'] ?? '', 0, 10)),
                'voucher_no'         => $vouCr ?: $vouDr,
                'transaction_type'   => $isCr ? 'CR' : 'DR',
                'party_name'         => $acNameCr ?: $acNameDr,
                'fine_weight'        => $fineCr,
                'silver_rate'        => $pRateCr,
                'amount'             => $amountCr,
                'fine_weight_dr'     => $fineDr,
                'silver_rate_dr'     => $sRateDr,
                'amount_dr_val'      => $amountDr,
                'account_group_name' => $row['account_group_name'] ?? '',
                'account_city'       => $row['account_city'] ?? '',
                'user_name'          => $row['user_name'] ?? 'Admin',
                'salesman_name'      => $row['salesman_name'] ?? '',
                'agent_name'         => $row['agent_name'] ?? '',
                'bhav'               => (int)($row['bhav'] ?? 0),
                'wo_sale'            => (int)($row['wo_sale'] ?? 0),
                'including_labour'   => (int)($row['including_labour'] ?? 0),
                'exclude_rate_book'  => (int)($row['exclude_rate_book'] ?? 0),
                'remarks'            => $row['remarks'] ?? '',
                'created_at'         => $row['created_at'] ?? '',
                'updated_at'         => $row['updated_at'] ?? ($row['created_at'] ?? ''),
            ];
        }

        // 2. Live Silver voucher_items (PURCHASE / SALE / METAL_RECEIPT / METAL_PAYMENT / Return)
        $viSql = "
            SELECT vi.id, vi.voucher_id, vi.entry_kind, vi.item_type, vi.metal_type,
                   vi.fine_weight, vi.metal_rate_per_gram, vi.metal_amount, vi.labour_amount,
                   vi.other_amount, vi.total_item_amount, vi.remarks,
                   v.voucher_type, v.voucher_no, v.series, v.voucher_date, v.narration, v.created_at,
                   COALESCE(pl.ledger_name, a.name, v.narration, 'Cash') AS party_name,
                   COALESCE(ag.name, '') AS account_group_name,
                   COALESCE(pl.city, a.city, '') AS account_city,
                   COALESCE(u.name, 'Admin') AS user_name
            FROM voucher_items vi
            JOIN vouchers v ON v.id = vi.voucher_id
            LEFT JOIN accounts a ON a.id = v.account_id
            LEFT JOIN voucher_entries ve_p ON ve_p.id = (
                SELECT ve2.id FROM voucher_entries ve2
                JOIN ledgers l2 ON l2.id = ve2.ledger_id
                LEFT JOIN account_groups ag2 ON ag2.id = l2.group_id
                WHERE ve2.voucher_id = v.id
                  AND COALESCE(ag2.name, '') NOT REGEXP 'Purchase|Sales'
                ORDER BY ve2.id ASC LIMIT 1
            )
            LEFT JOIN ledgers pl ON pl.id = ve_p.ledger_id
            LEFT JOIN account_groups ag ON ag.id = COALESCE(a.group_id, pl.group_id)
            LEFT JOIN users u ON u.id = v.created_by
            WHERE v.deleted_at IS NULL
              AND COALESCE(v.status, 'ACTIVE') != 'CANCELLED'
              AND v.voucher_type IN ('PURCHASE', 'SALE')
              AND UPPER(COALESCE(vi.metal_type, 'SILVER')) != 'GOLD'
              AND (vi.fine_weight != 0 OR vi.total_item_amount != 0 OR vi.metal_amount != 0)
        ";
        foreach ($db->query($viSql)->fetchAll(PDO::FETCH_ASSOC) as $vr) {
            $fine = abs((float)$vr['fine_weight']);
            $metalAmt = (float)$vr['metal_amount'];
            $totalAmt = (float)$vr['total_item_amount'];
            $amt = $includeLabour ? $totalAmt : ($metalAmt > 0 ? $metalAmt : max(0.0, $totalAmt - (float)$vr['labour_amount'] - (float)$vr['other_amount']));
            if ($fine == 0.0 && $amt == 0.0) continue;

            $rate = $fine > 0 ? round($amt / $fine, 2) : (float)$vr['metal_rate_per_gram'];
            $vNo = (!empty($vr['series']) ? $vr['series'] . '-' : '') . $vr['voucher_no'];
            $vType = strtoupper($vr['voucher_type']);
            $ek = strtoupper($vr['entry_kind'] ?? 'ITEM');
            $itType = strtoupper($vr['item_type'] ?? '');

            $isCr = ($vType === 'PURCHASE' && $itType !== 'R' && $ek !== 'METAL_PAYMENT')
                 || ($vType === 'SALE' && ($itType === 'R' || $ek === 'METAL_RECEIPT'));

            $all[] = [
                'id'                 => 1000000 + (int)$vr['id'],
                'source'             => 'VOUCHER_ITEM',
                'voucher_type'       => $vType,
                'date_cr'            => $isCr ? $vr['voucher_date'] : '',
                'vou_no_cr'          => $isCr ? $vNo : '',
                'ac_name_cr'         => $isCr ? $vr['party_name'] : '',
                'fine_cr'            => $isCr ? $fine : 0.0,
                'p_rate_cr'          => $isCr ? $rate : 0.0,
                'amount_cr'          => $isCr ? round($amt, 2) : 0.0,
                'date_dr'            => !$isCr ? $vr['voucher_date'] : '',
                'vou_no_dr'          => !$isCr ? $vNo : '',
                'ac_name_dr'         => !$isCr ? $vr['party_name'] : '',
                'fine_dr'            => !$isCr ? $fine : 0.0,
                's_rate_dr'          => !$isCr ? $rate : 0.0,
                'amount_dr'          => !$isCr ? round($amt, 2) : 0.0,
                'transaction_date'   => $vr['voucher_date'],
                'voucher_no'         => $vNo,
                'transaction_type'   => $isCr ? 'CR' : 'DR',
                'party_name'         => $vr['party_name'],
                'fine_weight'        => $isCr ? $fine : 0.0,
                'silver_rate'        => $isCr ? $rate : 0.0,
                'amount'             => $isCr ? round($amt, 2) : 0.0,
                'fine_weight_dr'     => !$isCr ? $fine : 0.0,
                'silver_rate_dr'     => !$isCr ? $rate : 0.0,
                'account_group_name' => $vr['account_group_name'],
                'account_city'       => $vr['account_city'],
                'user_name'          => $vr['user_name'],
                'salesman_name'      => '',
                'agent_name'         => '',
                'bhav'               => 0,
                'wo_sale'            => $vType === 'SALE' ? 1 : 0,
                'including_labour'   => $includeLabour ? 1 : 0,
                'exclude_rate_book'  => 0,
                'remarks'            => $vr['remarks'] ?: ($vr['narration'] ?? ''),
                'created_at'         => $vr['created_at'] ?? '',
                'updated_at'         => $vr['created_at'] ?? '',
            ];
        }

        // 3. Live Silver Bhav & Silver Adjustments from voucher_adjustments
        $vaSql = "
            SELECT va.*, v.voucher_type, v.voucher_no, v.series, v.voucher_date, v.created_at,
                   COALESCE(al.ledger_name, a.name, 'Cash') AS party_name,
                   COALESCE(ag.name, '') AS account_group_name,
                   COALESCE(al.city, a.city, '') AS account_city,
                   COALESCE(u.name, 'Admin') AS user_name
            FROM voucher_adjustments va
            JOIN vouchers v ON v.id = va.voucher_id
            LEFT JOIN ledgers al ON al.id = va.account_id
            LEFT JOIN accounts a ON a.id = v.account_id
            LEFT JOIN account_groups ag ON ag.id = COALESCE(al.group_id, a.group_id)
            LEFT JOIN users u ON u.id = v.created_by
            WHERE v.deleted_at IS NULL
              AND COALESCE(v.status, 'ACTIVE') != 'CANCELLED'
              AND (va.adj_category = 'SILVER_BHAV' OR (va.adj_category IN ('TRANSFER','BALANCE_ADJUST','ADJUST') AND va.silver_weight != 0))
        ";
        foreach ($db->query($vaSql)->fetchAll(PDO::FETCH_ASSOC) as $va) {
            $isBhavRow = strtoupper($va['adj_category']) === 'SILVER_BHAV';
            $fine = abs((float)($isBhavRow ? ($va['weight'] ?: $va['silver_weight']) : $va['silver_weight']));
            $amt = abs((float)$va['amount']);
            if ($fine == 0.0 && $amt == 0.0) continue;

            $rate = $fine > 0 ? round($amt / $fine, 2) : (float)$va['rate'];
            $vNo = (!empty($va['series']) ? $va['series'] . '-' : '') . $va['voucher_no'];
            $side = strtoupper($va['txn_side'] ?? '');
            $isCr = $isBhavRow ? ($side === 'PURCHASE') : ($side === 'CR');

            $all[] = [
                'id'                 => 2000000 + (int)$va['id'],
                'source'             => 'VOUCHER_ADJ',
                'voucher_type'       => strtoupper($va['voucher_type']),
                'date_cr'            => $isCr ? $va['voucher_date'] : '',
                'vou_no_cr'          => $isCr ? $vNo : '',
                'ac_name_cr'         => $isCr ? $va['party_name'] : '',
                'fine_cr'            => $isCr ? $fine : 0.0,
                'p_rate_cr'          => $isCr ? $rate : 0.0,
                'amount_cr'          => $isCr ? round($amt, 2) : 0.0,
                'date_dr'            => !$isCr ? $va['voucher_date'] : '',
                'vou_no_dr'          => !$isCr ? $vNo : '',
                'ac_name_dr'         => !$isCr ? $va['party_name'] : '',
                'fine_dr'            => !$isCr ? $fine : 0.0,
                's_rate_dr'          => !$isCr ? $rate : 0.0,
                'amount_dr'          => !$isCr ? round($amt, 2) : 0.0,
                'transaction_date'   => $va['voucher_date'],
                'voucher_no'         => $vNo,
                'transaction_type'   => $isCr ? 'CR' : 'DR',
                'party_name'         => $va['party_name'],
                'fine_weight'        => $isCr ? $fine : 0.0,
                'silver_rate'        => $isCr ? $rate : 0.0,
                'amount'             => $isCr ? round($amt, 2) : 0.0,
                'fine_weight_dr'     => !$isCr ? $fine : 0.0,
                'silver_rate_dr'     => !$isCr ? $rate : 0.0,
                'account_group_name' => $va['account_group_name'],
                'account_city'       => $va['account_city'],
                'user_name'          => $va['user_name'],
                'salesman_name'      => '',
                'agent_name'         => '',
                'bhav'               => $isBhavRow ? 1 : 0,
                'wo_sale'            => strtoupper($va['voucher_type']) === 'SALE' ? 1 : 0,
                'including_labour'   => 0,
                'exclude_rate_book'  => 0,
                'remarks'            => $va['narration'] ?: $va['adj_category'],
                'created_at'         => $va['created_at'] ?? '',
                'updated_at'         => $va['created_at'] ?? '',
            ];
        }

        // Apply non-date filters
        $search = !empty($filters['search']) ? strtolower(trim($filters['search'])) : '';
        $grp = (!empty($filters['account_group_name']) && !in_array(strtolower($filters['account_group_name']), ['all', ''], true)) ? trim($filters['account_group_name']) : '';
        $party = (!empty($filters['party_name']) && !in_array(strtolower($filters['party_name']), ['all', ''], true)) ? trim($filters['party_name']) : '';
        $city = (!empty($filters['account_city']) && !in_array(strtolower($filters['account_city']), ['all', ''], true)) ? trim($filters['account_city']) : '';
        $user = (!empty($filters['user_name']) && !in_array(strtolower($filters['user_name']), ['all', ''], true)) ? trim($filters['user_name']) : '';
        $sman = (!empty($filters['salesman_name']) && !in_array(strtolower($filters['salesman_name']), ['all', ''], true)) ? trim($filters['salesman_name']) : '';
        $agent = (!empty($filters['agent_name']) && !in_array(strtolower($filters['agent_name']), ['all', ''], true)) ? trim($filters['agent_name']) : '';

        return array_values(array_filter($all, function ($r) use ($search, $grp, $party, $city, $user, $sman, $agent, $woSale, $onlyBhav, $exclRateBook) {
            if ($woSale && ((int)$r['wo_sale'] === 1 || strtoupper($r['voucher_type']) === 'SALE')) return false;
            if ($onlyBhav && (int)$r['bhav'] !== 1) return false;
            if ($exclRateBook && (int)$r['exclude_rate_book'] === 1) return false;
            if ($grp !== '' && strcasecmp($r['account_group_name'], $grp) !== 0) return false;
            if ($party !== '' && strcasecmp($r['party_name'], $party) !== 0 && strcasecmp($r['ac_name_cr'], $party) !== 0 && strcasecmp($r['ac_name_dr'], $party) !== 0) return false;
            if ($city !== '' && strcasecmp($r['account_city'], $city) !== 0) return false;
            if ($user !== '' && strcasecmp($r['user_name'], $user) !== 0) return false;
            if ($sman !== '' && strcasecmp($r['salesman_name'], $sman) !== 0) return false;
            if ($agent !== '' && strcasecmp($r['agent_name'], $agent) !== 0) return false;
            if ($search !== '') {
                $hay = strtolower($r['ac_name_cr'] . ' ' . $r['ac_name_dr'] . ' ' . $r['vou_no_cr'] . ' ' . $r['vou_no_dr'] . ' ' . $r['remarks']);
                if (strpos($hay, $search) === false) return false;
            }
            return true;
        }));
    }

    public static function paginate(
        array $filters = [],
        string $sortBy = 'transaction_date',
        string $sortOrder = 'desc',
        int $page = 1,
        int $limit = 20
    ): array {
        $db = Database::getConnection();
        $all = self::fetchCombinedEntries($db, $filters);

        $fromDate = self::normalizeDate($filters['from_date'] ?? null);
        $toDate = self::normalizeDate($filters['to_date'] ?? null);

        $openingFine = 0.0;
        $openingAmount = 0.0;
        $filtered = [];

        foreach ($all as $r) {
            $d = $r['transaction_date'] ?? '';
            if ($fromDate && $d !== '' && $d < $fromDate) {
                $openingFine += (float)$r['fine_cr'] - (float)$r['fine_dr'];
                $openingAmount += (float)$r['amount_cr'] - (float)$r['amount_dr'];
                continue;
            }
            if ($toDate && $d !== '' && $d > $toDate) {
                continue;
            }
            $filtered[] = $r;
        }

        $openingRate = $openingFine != 0.0 ? round(abs($openingAmount / $openingFine), 2) : 0.0;

        $totalCrFine = 0.0;
        $totalCrAmount = 0.0;
        $totalDrFine = 0.0;
        $totalDrAmount = 0.0;
        foreach ($filtered as $r) {
            $totalCrFine += (float)$r['fine_cr'];
            $totalCrAmount += (float)$r['amount_cr'];
            $totalDrFine += (float)$r['fine_dr'];
            $totalDrAmount += (float)$r['amount_dr'];
        }

        $avgCrRate = $totalCrFine > 0 ? round($totalCrAmount / $totalCrFine, 2) : 0.0;
        $avgDrRate = $totalDrFine > 0 ? round($totalDrAmount / $totalDrFine, 2) : 0.0;

        $dayDiffFine = $totalCrFine - $totalDrFine;
        $dayDiffAmount = $totalCrAmount - $totalDrAmount;
        $dayDiffRate = $dayDiffFine != 0 ? round(abs($dayDiffAmount / $dayDiffFine), 2) : 0.0;

        $avgRateDiff = round($avgCrRate - $avgDrRate, 2);
        $avgRateAmountLG = round($avgRateDiff * $dayDiffFine, 2);

        $closingFine = $openingFine + $dayDiffFine;
        $closingAmount = $openingAmount + $dayDiffAmount;
        $closingRate = $closingFine != 0 ? round(abs($closingAmount / $closingFine), 2) : 0.0;

        // Optional Daily / Monthly Summary grouping
        $summaryType = strtoupper(trim((string)($filters['summary_type'] ?? 'NA')));
        if ($summaryType === 'DAILY' || $summaryType === 'MONTHLY') {
            $grouped = [];
            foreach ($filtered as $r) {
                $d = $r['transaction_date'] ?: date('Y-m-d');
                $key = $summaryType === 'MONTHLY' ? substr($d, 0, 7) : $d;
                if (!isset($grouped[$key])) {
                    $grouped[$key] = [
                        'id'                 => count($grouped) + 1,
                        'source'             => 'SUMMARY',
                        'date_cr'            => $key,
                        'vou_no_cr'          => 'SUMMARY',
                        'ac_name_cr'         => $summaryType === 'MONTHLY' ? "Month {$key}" : "Day {$key}",
                        'fine_cr'            => 0.0,
                        'p_rate_cr'          => 0.0,
                        'amount_cr'          => 0.0,
                        'date_dr'            => $key,
                        'vou_no_dr'          => 'SUMMARY',
                        'ac_name_dr'         => $summaryType === 'MONTHLY' ? "Month {$key}" : "Day {$key}",
                        'fine_dr'            => 0.0,
                        's_rate_dr'          => 0.0,
                        'amount_dr'          => 0.0,
                        'transaction_date'   => $key,
                        'voucher_no'         => 'SUMMARY',
                        'transaction_type'   => 'CR',
                        'party_name'         => $summaryType === 'MONTHLY' ? "Month {$key}" : "Day {$key}",
                        'fine_weight'        => 0.0,
                        'silver_rate'        => 0.0,
                        'amount'             => 0.0,
                        'fine_weight_dr'     => 0.0,
                        'silver_rate_dr'     => 0.0,
                        'account_group_name' => '',
                        'account_city'       => '',
                        'user_name'          => '',
                        'salesman_name'      => '',
                        'agent_name'         => '',
                        'bhav'               => 0,
                        'wo_sale'            => 0,
                        'including_labour'   => 0,
                        'exclude_rate_book'  => 0,
                        'remarks'            => '',
                        'created_at'         => $key,
                        'updated_at'         => $key,
                    ];
                }
                $grouped[$key]['fine_cr'] += (float)$r['fine_cr'];
                $grouped[$key]['amount_cr'] += (float)$r['amount_cr'];
                $grouped[$key]['fine_dr'] += (float)$r['fine_dr'];
                $grouped[$key]['amount_dr'] += (float)$r['amount_dr'];
                $grouped[$key]['fine_weight'] = $grouped[$key]['fine_cr'];
                $grouped[$key]['amount'] = $grouped[$key]['amount_cr'];
                $grouped[$key]['fine_weight_dr'] = $grouped[$key]['fine_dr'];
            }
            foreach ($grouped as &$g) {
                $g['p_rate_cr'] = $g['fine_cr'] > 0 ? round($g['amount_cr'] / $g['fine_cr'], 2) : 0.0;
                $g['s_rate_dr'] = $g['fine_dr'] > 0 ? round($g['amount_dr'] / $g['fine_dr'], 2) : 0.0;
                $g['silver_rate'] = $g['p_rate_cr'];
                $g['silver_rate_dr'] = $g['s_rate_dr'];
            }
            $filtered = array_values($grouped);
        }

        $asc = strtolower($sortOrder) === 'asc';
        usort($filtered, function ($a, $b) use ($sortBy, $asc) {
            $va = $a[$sortBy] ?? $a['transaction_date'] ?? '';
            $vb = $b[$sortBy] ?? $b['transaction_date'] ?? '';
            $cmp = is_numeric($va) && is_numeric($vb) ? ($va <=> $vb) : strcmp((string)$va, (string)$vb);
            return $asc ? $cmp : -$cmp;
        });

        $totalRecords = count($filtered);
        $totalPages = $limit > 0 ? max(1, (int)ceil($totalRecords / $limit)) : 1;
        $offset = max(0, ($page - 1) * $limit);
        $items = array_slice($filtered, $offset, $limit);

        return [
            'items'           => $items,
            'total'           => $totalRecords,
            'page'            => $page,
            'limit'           => $limit,
            'total_pages'     => $totalPages,
            'totals'          => [
                'total_cr_fine'   => round($totalCrFine, 3),
                'total_cr_amount' => round($totalCrAmount, 2),
                'avg_cr_rate'     => $avgCrRate,
                'total_dr_fine'   => round($totalDrFine, 3),
                'total_dr_amount' => round($totalDrAmount, 2),
                'avg_dr_rate'     => $avgDrRate,
            ],
            'opening_balance' => [
                'fine'   => round($openingFine, 3),
                'amount' => round($openingAmount, 2),
                'rate'   => $openingRate,
                'val4'   => 0,
            ],
            'summary'         => [
                'day_difference_fine'   => round($dayDiffFine, 3),
                'day_difference_rate'   => $dayDiffRate,
                'day_difference_amount' => round($dayDiffAmount, 2),
                'avg_rate_lg_rate'      => $avgRateDiff,
                'avg_rate_lg_amount'    => $avgRateAmountLG,
                'closing_fine'          => round($closingFine, 3),
                'closing_amount'        => round($closingAmount, 2),
                'closing_rate'          => $closingRate,
                'closing_val4'          => 0,
            ],
        ];
    }

    public static function findById(int $id): ?array {
        $db = Database::getConnection();
        $stmt = $db->prepare("SELECT * FROM silver_bullion WHERE id = :id LIMIT 1");
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) return null;

        $fineCr = (float)($row['fine_cr'] ?? 0);
        $pRateCr = (float)($row['p_rate_cr'] ?? 0);
        $amountCr = (float)($row['amount_cr'] ?? 0);
        $fineDr = (float)($row['fine_dr'] ?? 0);
        $sRateDr = (float)($row['s_rate_dr'] ?? 0);
        $amountDr = (float)($row['amount_dr'] ?? 0);

        $dateCr = $row['date_cr'] ?? '';
        $dateDr = $row['date_dr'] ?? '';
        $vouCr = $row['vou_no_cr'] ?? '';
        $vouDr = $row['vou_no_dr'] ?? '';
        $acNameCr = $row['ac_name_cr'] ?? '';
        $acNameDr = $row['ac_name_dr'] ?? '';

        $isCr = $fineCr > 0 || $amountCr > 0 || !empty($acNameCr);
        $type = $isCr ? 'CR' : 'DR';

        return [
            'id'                 => (int)$row['id'],
            'date_cr'            => $dateCr,
            'vou_no_cr'          => $vouCr,
            'ac_name_cr'         => $acNameCr,
            'fine_cr'            => $fineCr,
            'p_rate_cr'          => $pRateCr,
            'amount_cr'          => $amountCr,
            'date_dr'            => $dateDr,
            'vou_no_dr'          => $vouDr,
            'ac_name_dr'         => $acNameDr,
            'fine_dr'            => $fineDr,
            's_rate_dr'          => $sRateDr,
            'amount_dr'          => $amountDr,
            'transaction_date'   => $dateCr ?: ($dateDr ?: substr($row['created_at'] ?? '', 0, 10)),
            'voucher_no'         => $vouCr ?: $vouDr,
            'transaction_type'   => $type,
            'party_name'         => $acNameCr ?: $acNameDr,
            'fine_weight'        => $fineCr,
            'silver_rate'        => $pRateCr,
            'amount'             => $amountCr,
            'fine_weight_dr'     => $fineDr,
            'silver_rate_dr'     => $sRateDr,
            'amount_dr'          => $amountDr,
            'account_group_name' => $row['account_group_name'] ?? '',
            'account_city'       => $row['account_city'] ?? '',
            'user_name'          => $row['user_name'] ?? 'Admin',
            'salesman_name'      => $row['salesman_name'] ?? '',
            'agent_name'         => $row['agent_name'] ?? '',
            'bhav'               => (int)($row['bhav'] ?? 0),
            'wo_sale'            => (int)($row['wo_sale'] ?? 0),
            'including_labour'   => (int)($row['including_labour'] ?? 0),
            'exclude_rate_book'  => (int)($row['exclude_rate_book'] ?? 0),
            'remarks'            => $row['remarks'] ?? '',
            'created_at'         => $row['created_at'] ?? '',
            'updated_at'         => $row['updated_at'] ?? ($row['created_at'] ?? ''),
        ];
    }

    public static function create(array $data): array {
        $db = Database::getConnection();

        $transactionDate = !empty($data['transaction_date']) ? $data['transaction_date'] : date('Y-m-d');
        $transactionType = strtoupper(trim((string)($data['transaction_type'] ?? 'CR')));
        if (!in_array($transactionType, ['CR', 'DR'])) {
            $transactionType = 'CR';
        }

        $voucherNo = !empty($data['voucher_no']) ? trim((string)$data['voucher_no']) : '';
        if ($voucherNo === '') {
            $voucherNo = 'SB-' . $transactionType . '-' . date('ymd') . '-' . rand(100, 999);
        }

        $partyName = trim((string)($data['party_name'] ?? ($data['ac_name_cr'] ?? ($data['ac_name_dr'] ?? ''))));
        if ($partyName === '') {
            throw new Exception('Party Name is required.');
        }

        $dateCr = !empty($data['date_cr']) ? $data['date_cr'] : ($transactionType === 'CR' ? $transactionDate : null);
        $vouCr = !empty($data['vou_no_cr']) ? $data['vou_no_cr'] : ($transactionType === 'CR' ? $voucherNo : null);
        $acNameCr = !empty($data['ac_name_cr']) ? $data['ac_name_cr'] : ($transactionType === 'CR' ? $partyName : null);
        $fineCr = isset($data['fine_cr']) ? (float)$data['fine_cr'] : (isset($data['fine_weight']) ? (float)$data['fine_weight'] : 0.0);
        $pRateCr = isset($data['p_rate_cr']) ? (float)$data['p_rate_cr'] : (isset($data['silver_rate']) ? (float)$data['silver_rate'] : 0.0);
        $amountCr = isset($data['amount_cr']) ? (float)$data['amount_cr'] : (isset($data['amount']) ? (float)$data['amount'] : ($fineCr * $pRateCr));

        $dateDr = !empty($data['date_dr']) ? $data['date_dr'] : ($transactionType === 'DR' ? $transactionDate : null);
        $vouDr = !empty($data['vou_no_dr']) ? $data['vou_no_dr'] : ($transactionType === 'DR' ? $voucherNo : null);
        $acNameDr = !empty($data['ac_name_dr']) ? $data['ac_name_dr'] : ($transactionType === 'DR' ? $partyName : null);
        $fineDr = isset($data['fine_dr']) ? (float)$data['fine_dr'] : (isset($data['fine_weight_dr']) ? (float)$data['fine_weight_dr'] : 0.0);
        $sRateDr = isset($data['s_rate_dr']) ? (float)$data['s_rate_dr'] : (isset($data['silver_rate_dr']) ? (float)$data['silver_rate_dr'] : 0.0);
        $amountDr = isset($data['amount_dr']) ? (float)$data['amount_dr'] : ($fineDr * $sRateDr);

        if ($transactionType === 'CR') {
            if ($amountCr == 0.0 && $fineCr > 0 && $pRateCr > 0) {
                $amountCr = round($fineCr * $pRateCr, 2);
            }
        } else if ($transactionType === 'DR') {
            if ($amountDr == 0.0 && $fineDr > 0 && $sRateDr > 0) {
                $amountDr = round($fineDr * $sRateDr, 2);
            }
        }

        $accountGroupName = trim((string)($data['account_group_name'] ?? ''));
        $accountCity = trim((string)($data['account_city'] ?? ''));
        $userName = trim((string)($data['user_name'] ?? 'Admin'));
        $salesmanName = trim((string)($data['salesman_name'] ?? ''));
        $agentName = trim((string)($data['agent_name'] ?? ''));

        $bhav = !empty($data['bhav']) ? 1 : 0;
        $woSale = !empty($data['wo_sale']) ? 1 : 0;
        $includingLabour = !empty($data['including_labour']) ? 1 : 0;
        $excludeRateBook = !empty($data['exclude_rate_book']) ? 1 : 0;
        $remarks = trim((string)($data['remarks'] ?? ''));

        $sql = "INSERT INTO silver_bullion (
                    date_cr, vou_no_cr, ac_name_cr, fine_cr, p_rate_cr, amount_cr,
                    date_dr, vou_no_dr, ac_name_dr, fine_dr, s_rate_dr, amount_dr,
                    account_group_name, account_city, user_name, salesman_name, agent_name,
                    bhav, wo_sale, including_labour, exclude_rate_book, remarks, created_at
                ) VALUES (
                    :date_cr, :vou_no_cr, :ac_name_cr, :fine_cr, :p_rate_cr, :amount_cr,
                    :date_dr, :vou_no_dr, :ac_name_dr, :fine_dr, :s_rate_dr, :amount_dr,
                    :account_group_name, :account_city, :user_name, :salesman_name, :agent_name,
                    :bhav, :wo_sale, :including_labour, :exclude_rate_book, :remarks, NOW()
                )";

        $stmt = $db->prepare($sql);
        $stmt->execute([
            'date_cr'            => $dateCr,
            'vou_no_cr'          => $vouCr,
            'ac_name_cr'         => $acNameCr,
            'fine_cr'            => $fineCr,
            'p_rate_cr'          => $pRateCr,
            'amount_cr'          => $amountCr,
            'date_dr'            => $dateDr,
            'vou_no_dr'          => $vouDr,
            'ac_name_dr'         => $acNameDr,
            'fine_dr'            => $fineDr,
            's_rate_dr'          => $sRateDr,
            'amount_dr'          => $amountDr,
            'account_group_name' => $accountGroupName,
            'account_city'       => $accountCity,
            'user_name'          => $userName,
            'salesman_name'      => $salesmanName,
            'agent_name'         => $agentName,
            'bhav'               => $bhav,
            'wo_sale'            => $woSale,
            'including_labour'   => $includingLabour,
            'exclude_rate_book'  => $excludeRateBook,
            'remarks'            => $remarks,
        ]);

        $id = (int)$db->lastInsertId();
        return self::findById($id);
    }

    public static function update(int $id, array $data): array {
        $existing = self::findById($id);
        if (!$existing) {
            throw new Exception("Silver Bullion record #{$id} not found.");
        }

        $db = Database::getConnection();

        $transactionDate = !empty($data['transaction_date']) ? $data['transaction_date'] : $existing['transaction_date'];
        $transactionType = !empty($data['transaction_type']) ? strtoupper(trim((string)$data['transaction_type'])) : $existing['transaction_type'];
        $voucherNo = isset($data['voucher_no']) ? trim((string)$data['voucher_no']) : $existing['voucher_no'];
        $partyName = isset($data['party_name']) ? trim((string)$data['party_name']) : $existing['party_name'];

        if ($partyName === '') {
            throw new Exception('Party Name is required.');
        }

        $dateCr = array_key_exists('date_cr', $data) ? $data['date_cr'] : ($transactionType === 'CR' ? $transactionDate : $existing['date_cr']);
        $vouCr = array_key_exists('vou_no_cr', $data) ? $data['vou_no_cr'] : ($transactionType === 'CR' ? $voucherNo : $existing['vou_no_cr']);
        $acNameCr = array_key_exists('ac_name_cr', $data) ? $data['ac_name_cr'] : ($transactionType === 'CR' ? $partyName : $existing['ac_name_cr']);
        $fineCr = isset($data['fine_cr']) ? (float)$data['fine_cr'] : (isset($data['fine_weight']) ? (float)$data['fine_weight'] : (float)$existing['fine_cr']);
        $pRateCr = isset($data['p_rate_cr']) ? (float)$data['p_rate_cr'] : (isset($data['silver_rate']) ? (float)$data['silver_rate'] : (float)$existing['p_rate_cr']);
        $amountCr = isset($data['amount_cr']) ? (float)$data['amount_cr'] : (isset($data['amount']) ? (float)$data['amount'] : (float)$existing['amount_cr']);

        $dateDr = array_key_exists('date_dr', $data) ? $data['date_dr'] : ($transactionType === 'DR' ? $transactionDate : $existing['date_dr']);
        $vouDr = array_key_exists('vou_no_dr', $data) ? $data['vou_no_dr'] : ($transactionType === 'DR' ? $voucherNo : $existing['vou_no_dr']);
        $acNameDr = array_key_exists('ac_name_dr', $data) ? $data['ac_name_dr'] : ($transactionType === 'DR' ? $partyName : $existing['ac_name_dr']);
        $fineDr = isset($data['fine_dr']) ? (float)$data['fine_dr'] : (isset($data['fine_weight_dr']) ? (float)$data['fine_weight_dr'] : (float)$existing['fine_dr']);
        $sRateDr = isset($data['s_rate_dr']) ? (float)$data['s_rate_dr'] : (isset($data['silver_rate_dr']) ? (float)$data['silver_rate_dr'] : (float)$existing['s_rate_dr']);
        $amountDr = isset($data['amount_dr']) ? (float)$data['amount_dr'] : (float)$existing['amount_dr'];

        if ($transactionType === 'CR' && $amountCr == 0.0 && $fineCr > 0 && $pRateCr > 0) {
            $amountCr = round($fineCr * $pRateCr, 2);
        } else if ($transactionType === 'DR' && $amountDr == 0.0 && $fineDr > 0 && $sRateDr > 0) {
            $amountDr = round($fineDr * $sRateDr, 2);
        }

        $accountGroupName = isset($data['account_group_name']) ? trim((string)$data['account_group_name']) : $existing['account_group_name'];
        $accountCity = isset($data['account_city']) ? trim((string)$data['account_city']) : $existing['account_city'];
        $userName = isset($data['user_name']) ? trim((string)$data['user_name']) : $existing['user_name'];
        $salesmanName = isset($data['salesman_name']) ? trim((string)$data['salesman_name']) : $existing['salesman_name'];
        $agentName = isset($data['agent_name']) ? trim((string)$data['agent_name']) : $existing['agent_name'];

        $bhav = isset($data['bhav']) ? (!empty($data['bhav']) ? 1 : 0) : $existing['bhav'];
        $woSale = isset($data['wo_sale']) ? (!empty($data['wo_sale']) ? 1 : 0) : $existing['wo_sale'];
        $includingLabour = isset($data['including_labour']) ? (!empty($data['including_labour']) ? 1 : 0) : $existing['including_labour'];
        $excludeRateBook = isset($data['exclude_rate_book']) ? (!empty($data['exclude_rate_book']) ? 1 : 0) : $existing['exclude_rate_book'];
        $remarks = isset($data['remarks']) ? trim((string)$data['remarks']) : $existing['remarks'];

        $sql = "UPDATE silver_bullion SET
                    date_cr            = :date_cr,
                    vou_no_cr          = :vou_no_cr,
                    ac_name_cr         = :ac_name_cr,
                    fine_cr            = :fine_cr,
                    p_rate_cr          = :p_rate_cr,
                    amount_cr          = :amount_cr,
                    date_dr            = :date_dr,
                    vou_no_dr          = :vou_no_dr,
                    ac_name_dr         = :ac_name_dr,
                    fine_dr            = :fine_dr,
                    s_rate_dr          = :s_rate_dr,
                    amount_dr          = :amount_dr,
                    account_group_name = :account_group_name,
                    account_city       = :account_city,
                    user_name          = :user_name,
                    salesman_name      = :salesman_name,
                    agent_name         = :agent_name,
                    bhav               = :bhav,
                    wo_sale            = :wo_sale,
                    including_labour   = :including_labour,
                    exclude_rate_book  = :exclude_rate_book,
                    remarks            = :remarks,
                    updated_at         = NOW()
                WHERE id = :id";

        $stmt = $db->prepare($sql);
        $stmt->execute([
            'id'                 => $id,
            'date_cr'            => $dateCr,
            'vou_no_cr'          => $vouCr,
            'ac_name_cr'         => $acNameCr,
            'fine_cr'            => $fineCr,
            'p_rate_cr'          => $pRateCr,
            'amount_cr'          => $amountCr,
            'date_dr'            => $dateDr,
            'vou_no_dr'          => $vouDr,
            'ac_name_dr'         => $acNameDr,
            'fine_dr'            => $fineDr,
            's_rate_dr'          => $sRateDr,
            'amount_dr'          => $amountDr,
            'account_group_name' => $accountGroupName,
            'account_city'       => $accountCity,
            'user_name'          => $userName,
            'salesman_name'      => $salesmanName,
            'agent_name'         => $agentName,
            'bhav'               => $bhav,
            'wo_sale'            => $woSale,
            'including_labour'   => $includingLabour,
            'exclude_rate_book'  => $excludeRateBook,
            'remarks'            => $remarks,
        ]);

        return self::findById($id);
    }

    public static function delete(int $id): bool {
        $db = Database::getConnection();
        $stmt = $db->prepare("DELETE FROM silver_bullion WHERE id = :id");
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount() > 0;
    }

    public static function filterOptions(): array {
        $db = Database::getConnection();

        // Collect distinct parties from both credit and debit
        $partiesCr = $db->query("SELECT DISTINCT ac_name_cr FROM silver_bullion WHERE ac_name_cr IS NOT NULL AND TRIM(ac_name_cr) != ''")->fetchAll(PDO::FETCH_COLUMN);
        $partiesDr = $db->query("SELECT DISTINCT ac_name_dr FROM silver_bullion WHERE ac_name_dr IS NOT NULL AND TRIM(ac_name_dr) != ''")->fetchAll(PDO::FETCH_COLUMN);
        $parties = array_values(array_unique(array_filter(array_merge($partiesCr, $partiesDr))));
        sort($parties);

        if (empty($parties)) {
            $parties = $db->query("SELECT DISTINCT Name FROM customer ORDER BY Name ASC LIMIT 50")->fetchAll(PDO::FETCH_COLUMN);
        }

        // Groups
        $groups = $db->query("SELECT DISTINCT account_group_name FROM silver_bullion WHERE account_group_name IS NOT NULL AND TRIM(account_group_name) != ''")->fetchAll(PDO::FETCH_COLUMN);
        if (empty($groups)) {
            $groups = $db->query("SELECT DISTINCT name FROM account_groups ORDER BY name ASC")->fetchAll(PDO::FETCH_COLUMN);
        }

        // Cities
        $cities = $db->query("SELECT DISTINCT account_city FROM silver_bullion WHERE account_city IS NOT NULL AND TRIM(account_city) != ''")->fetchAll(PDO::FETCH_COLUMN);
        if (empty($cities)) {
            $cities = $db->query("SELECT DISTINCT City FROM customer WHERE City IS NOT NULL AND City != '' ORDER BY City ASC LIMIT 30")->fetchAll(PDO::FETCH_COLUMN);
        }

        // Users
        $users = $db->query("SELECT DISTINCT user_name FROM silver_bullion WHERE user_name IS NOT NULL AND TRIM(user_name) != ''")->fetchAll(PDO::FETCH_COLUMN);
        if (empty($users)) {
            $users = $db->query("SELECT DISTINCT username FROM users ORDER BY username ASC")->fetchAll(PDO::FETCH_COLUMN);
        }

        // Salesmen
        $salesmen = $db->query("SELECT DISTINCT salesman_name FROM silver_bullion WHERE salesman_name IS NOT NULL AND TRIM(salesman_name) != ''")->fetchAll(PDO::FETCH_COLUMN);
        if (empty($salesmen)) {
            $salesmen = ['Amit', 'Rakesh', 'Paresh', 'Suresh', 'Deepak'];
        }

        // Agents
        $agents = $db->query("SELECT DISTINCT agent_name FROM silver_bullion WHERE agent_name IS NOT NULL AND TRIM(agent_name) != ''")->fetchAll(PDO::FETCH_COLUMN);
        if (empty($agents)) {
            $agents = ['Ketan', 'Nilesh', 'Manoj', 'Jayesh'];
        }

        return [
            'groups'   => $groups,
            'parties'  => $parties,
            'cities'   => $cities,
            'users'    => $users,
            'salesmen' => $salesmen,
            'agents'   => $agents,
        ];
    }

    private static function normalizeDate(?string $d): ?string {
        if (!$d) return null;
        $d = trim($d);
        if ($d === '') return null;
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) return $d;
        if (preg_match('/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/', $d, $m)) {
            return sprintf('%04d-%02d-%02d', (int)$m[3], (int)$m[2], (int)$m[1]);
        }
        $ts = strtotime($d);
        return $ts ? date('Y-m-d', $ts) : $d;
    }
}
