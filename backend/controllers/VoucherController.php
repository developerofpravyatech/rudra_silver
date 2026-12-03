<?php
namespace Controllers;

use Helpers\Response;
use Helpers\Validator;
use Models\Voucher;
use Exception;

class VoucherController {
    public static function listVouchers(): void {
        $limit = max(1, (int)($_GET['limit'] ?? 50));
        $voucherType = strtoupper($_GET['voucher_type'] ?? '');
        $paymentStatus = strtoupper($_GET['payment_status'] ?? '');
        $db = \Config\Database::getConnection();
        try {
            $conditions = [];
            $params = [];
            
            if (!empty($voucherType)) {
                $allowedTypes = ['RECEIPT', 'PAYMENT', 'CONTRA', 'JOURNAL', 'SALE', 'PURCHASE'];
                if (in_array($voucherType, $allowedTypes)) {
                    $conditions[] = 'v.voucher_type = :vtype';
                    $params[':vtype'] = $voucherType;
                }
            }
            
            // Date-wise filtering
            if (!empty($_GET['from_date'])) {
                $conditions[] = 'v.voucher_date >= :from_date';
                $params[':from_date'] = $_GET['from_date'];
            }
            if (!empty($_GET['to_date'])) {
                $conditions[] = 'v.voucher_date <= :to_date';
                $params[':to_date'] = $_GET['to_date'];
            }
            
            // Payment status filtering
            if (!empty($paymentStatus)) {
                $allowedStatuses = ['PAID', 'PARTIAL', 'UNPAID'];
                if (in_array($paymentStatus, $allowedStatuses)) {
                    $conditions[] = 'v.payment_status = :pstatus';
                    $params[':pstatus'] = $paymentStatus;
                }
            }
            
            // Search by invoice/voucher number, party name, or mobile number.
            if (!empty($_GET['search'])) {
                $search = trim((string)$_GET['search']);
                $conditions[] = "(CAST(v.voucher_no AS CHAR) LIKE :search_no OR COALESCE(v.series, '') LIKE :search_series OR COALESCE(a.name, '') LIKE :search_party OR COALESCE(a.mobile, '') LIKE :search_mobile)";
                $searchLike = '%' . $search . '%';
                $params[':search_no'] = $searchLike;
                $params[':search_series'] = $searchLike;
                $params[':search_party'] = $searchLike;
                $params[':search_mobile'] = $searchLike;
            }

            // Backward-compatible exact voucher number filter.
            if (!empty($_GET['voucher_no'])) {
                $conditions[] = 'v.voucher_no = :voucher_no';
                $params[':voucher_no'] = (int)$_GET['voucher_no'];
            }
            
            $where = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
            
            $countStmt = $db->prepare("SELECT COUNT(*) FROM vouchers v LEFT JOIN accounts a ON a.id = v.account_id $where");
            foreach ($params as $k => $v) $countStmt->bindValue($k, $v);
            $countStmt->execute();
            $total = (int)$countStmt->fetchColumn();
            
            $page = max(1, (int)($_GET['page'] ?? 1));
            $limit = max(1, min(100, (int)($_GET['limit'] ?? $limit)));
            $offset = ($page - 1) * $limit;
            
            $stmt = $db->prepare("
                SELECT v.id, v.voucher_no, v.voucher_date, v.voucher_type, v.series,
                       v.gross_amount, v.discount_amount, v.net_amount,
                       v.taxable_amount,
                       COALESCE(v.paid_amount, 0) AS paid_amount,
                       COALESCE(v.outstanding_amount, v.net_amount) AS outstanding_amount,
                       COALESCE(v.payment_status, 'UNPAID') AS payment_status,
                       (COALESCE(v.cgst_amount,0) + COALESCE(v.sgst_amount,0) + COALESCE(v.igst_amount,0)) AS gst_amount,
                       a.name AS account_name, a.mobile AS account_mobile,
                       (SELECT COUNT(*) FROM voucher_items vi WHERE vi.voucher_id = v.id) AS items_count,
                       (SELECT COALESCE(SUM(vi.net_weight), 0) FROM voucher_items vi WHERE vi.voucher_id = v.id) AS total_weight,
                       v.created_at 
                FROM vouchers v 
                LEFT JOIN accounts a ON a.id = v.account_id 
                $where
                ORDER BY v.voucher_date DESC, v.created_at DESC 
                LIMIT :limit OFFSET :offset
            ");
            foreach ($params as $k => $v) $stmt->bindValue($k, $v);
            $stmt->bindValue(':limit', $limit, \PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, \PDO::PARAM_INT);
            $stmt->execute();
            $rows = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            
            \Helpers\Response::json(['items' => $rows, 'total' => $total, 'page' => $page, 'limit' => $limit]);
        } catch (\Exception $e) {
            \Helpers\Response::error($e->getMessage(), 500);
        }
    }

    public static function getVoucher(int $id): void {
        $voucher = \Models\Voucher::getById($id);
        if (!$voucher) {
            \Helpers\Response::error('Voucher not found', 404);
        }
        \Helpers\Response::json($voucher);
    }

    public static function createVoucher(): void {
        $body = Validator::getJsonBody();

        if (empty($body['voucher_type'])) {
            \Helpers\Response::error('Voucher type is required', 400);
        }

        if (empty($body['account_id'])) {
            \Helpers\Response::error('Account is required', 400);
        }

        try {
            $result = \Models\Voucher::create($body);
            \Helpers\Response::json($result, 201);
        } catch (Exception $e) {
            \Helpers\Response::error($e->getMessage(), 500);
        }
    }

    public static function deleteVoucher(int $id): void {
        $voucher = \Models\Voucher::getById($id);
        if (!$voucher) {
            \Helpers\Response::error('Voucher not found', 404);
            return;
        }

        try {
            // First, check for any referenced payment vouchers
            $db = \Config\Database::getConnection();
            $checkStmt = $db->prepare("
                SELECT COUNT(*) as cnt FROM payment_splits WHERE voucher_id = :id
            ");
            $checkStmt->execute(['id' => $id]);
            $check = $checkStmt->fetch();
            
            if ($check['cnt'] > 0) {
                \Helpers\Response::error("Cannot delete voucher #$id: There are $check[cnt] payment(s) allocated against it. Please unallocate payment voucher(s) first.", 400);
                return;
            }
            
            \Models\Voucher::deleteVoucher($id);
            \Helpers\Response::json(['success' => true, 'message' => 'Voucher deleted successfully.']);
        } catch (Exception $e) {
            \Helpers\Response::error($e->getMessage(), 500);
        }
    }

    public static function updateVoucher(int $id): void {
        $existing = \Models\Voucher::getById($id);
        if (!$existing) {
            \Helpers\Response::error('Voucher not found', 404);
        }
        $body = Validator::getJsonBody();
        if (empty($body['account_id']) && !empty($existing['account_id'])) {
            $body['account_id'] = $existing['account_id'];
        }
        try {
            \Models\Voucher::updateVoucher($id, $body);
            $updated = \Models\Voucher::getById($id);
            \Helpers\Response::json($updated ?: ['success' => true]);
        } catch (\Throwable $e) {
            \Helpers\Response::error($e->getMessage(), 500);
        }
    }

    public static function fetchPreviousVoucher(): void {
        $id = (int)($_GET['id'] ?? 0);
        $db = \Config\Database::getConnection();
        if ($id > 0) {
            $stmt = $db->prepare("SELECT id FROM vouchers WHERE id < :id AND deleted_at IS NULL ORDER BY id DESC LIMIT 1");
            $stmt->execute(['id' => $id]);
        } else {
            $stmt = $db->query("SELECT id FROM vouchers WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 1");
        }
        $prevId = $stmt->fetchColumn();
        if (!$prevId) {
            \Helpers\Response::json(null);
        }
        \Helpers\Response::json(\Models\Voucher::getById((int)$prevId));
    }

    public static function fetchNextVoucher(): void {
        $id = (int)($_GET['id'] ?? 0);
        $db = \Config\Database::getConnection();
        $stmt = $db->prepare("SELECT id FROM vouchers WHERE id > :id AND deleted_at IS NULL ORDER BY id ASC LIMIT 1");
        $stmt->execute(['id' => $id]);
        $nextId = $stmt->fetchColumn();
        if (!$nextId) {
            \Helpers\Response::json(null);
        }
        \Helpers\Response::json(\Models\Voucher::getById((int)$nextId));
    }

    public static function searchVouchers(): void {
        $query = trim((string)($_GET['query'] ?? $_GET['search'] ?? ''));
        $db = \Config\Database::getConnection();
        $sql = "
            SELECT v.id, v.voucher_no, v.series, v.voucher_type, v.voucher_date,
                   v.net_amount, v.payment_status, a.name AS account_name, a.mobile AS account_mobile
            FROM vouchers v
            LEFT JOIN accounts a ON a.id = v.account_id
            WHERE v.deleted_at IS NULL
        ";
        $params = [];
        if ($query !== '') {
            $sql .= " AND (CAST(v.voucher_no AS CHAR) LIKE :q1 OR COALESCE(v.series, '') LIKE :q2 OR COALESCE(a.name, '') LIKE :q3 OR COALESCE(a.mobile, '') LIKE :q4 OR COALESCE(v.narration, '') LIKE :q5)";
            $like = '%' . $query . '%';
            $params = ['q1' => $like, 'q2' => $like, 'q3' => $like, 'q4' => $like, 'q5' => $like];
        }
        $sql .= " ORDER BY v.voucher_date DESC, v.id DESC LIMIT 50";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        \Helpers\Response::json($stmt->fetchAll(\PDO::FETCH_ASSOC));
    }
}