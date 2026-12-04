<?php
namespace Controllers;

use Models\Ledger;

class LedgerController {
    public static function list(): void {
        $result = Ledger::getAll($_GET);
        echo json_encode(['success' => true, 'data' => $result['data'], 'total' => $result['total'], 'page' => $result['page'], 'limit' => $result['limit']]);
    }

    public static function view(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        $ledger = Ledger::getById($id);
        if (!$ledger) { http_response_code(404); echo json_encode(['success' => false, 'message' => 'Not found']); return; }
        echo json_encode(['success' => true, 'data' => $ledger]);
    }

    public static function getById(int $id = 0): void { self::view($id); }

    public static function create(): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        $errors = [];
        if (trim((string)($data['ledger_name'] ?? '')) === '') $errors['ledger_name'] = 'Ledger Name is required.';
        if (empty($data['group_id']) || (int)$data['group_id'] <= 0) $errors['group_id'] = 'Account Group is required.';
        if (!empty($data['mobile']) && !preg_match('/^\d{10}$/', trim((string)$data['mobile']))) $errors['mobile'] = 'Mobile number must be 10 digits.';
        if (!empty($data['email']) && !filter_var(trim((string)$data['email']), FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (!empty($data['gst_no']) && !preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i', trim((string)$data['gst_no']))) {
            $errors['gst_no'] = 'GST Number must be a valid 15-character GSTIN.';
        }
        if (isset($data['opening_balance']) && (float)$data['opening_balance'] < 0) $errors['opening_balance'] = 'Opening balance must be >= 0.';
        if (!empty($errors)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => reset($errors), 'errors' => $errors]);
            return;
        }
        $data['ledger_name'] = trim((string)$data['ledger_name']);
        try {
            $ledger = Ledger::create($data);
            http_response_code(201);
            echo json_encode(['success' => true, 'message' => 'Ledger created', 'data' => $ledger]);
        } catch (\Exception $e) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function update(int $id = 0): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        if (!$id) $id = (int)($_GET['id'] ?? $data['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        $errors = [];
        if (trim((string)($data['ledger_name'] ?? '')) === '') $errors['ledger_name'] = 'Ledger Name is required.';
        if (empty($data['group_id']) || (int)$data['group_id'] <= 0) $errors['group_id'] = 'Account Group is required.';
        if (!empty($data['mobile']) && !preg_match('/^\d{10}$/', trim((string)$data['mobile']))) $errors['mobile'] = 'Mobile number must be 10 digits.';
        if (!empty($data['email']) && !filter_var(trim((string)$data['email']), FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (!empty($data['gst_no']) && !preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i', trim((string)$data['gst_no']))) {
            $errors['gst_no'] = 'GST Number must be a valid 15-character GSTIN.';
        }
        if (!empty($errors)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => reset($errors), 'errors' => $errors]);
            return;
        }
        $data['ledger_name'] = trim((string)$data['ledger_name']);
        try {
            $ledger = Ledger::update($id, $data);
            echo json_encode(['success' => true, 'message' => 'Ledger updated', 'data' => $ledger]);
        } catch (\Exception $e) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function delete(int $id = 0): void {
        $data = json_decode(file_get_contents('php://input'), true) ?? [];
        if (!$id) $id = (int)($_GET['id'] ?? $data['id'] ?? 0);
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        try {
            Ledger::delete($id);
            echo json_encode(['success' => true, 'message' => 'Ledger deleted']);
        } catch (\Exception $e) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public static function nextCode(): void {
        echo json_encode(['success' => true, 'code' => Ledger::nextCode()]);
    }

    public static function dropdown(): void {
        echo json_encode(['success' => true, 'data' => Ledger::getAllForDropdown()]);
    }

    public static function filterOptions(): void {
        echo json_encode(['success' => true, 'data' => Ledger::filterOptions()]);
    }

    public static function balance(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $date = !empty($_GET['as_on']) ? $_GET['as_on'] : null;
        $excludeVoucherId = !empty($_GET['exclude_voucher_id']) ? (int)$_GET['exclude_voucher_id'] : null;
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        echo json_encode(['success' => true, 'data' => Ledger::getBalance($id, $date, $excludeVoucherId)]);
    }

<<<<<<< HEAD
    public static function exportCsv(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        if (!$id) { http_response_code(400); header('Content-Type: application/json'); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        $from = !empty($_GET['from']) ? $_GET['from'] : null;
        $to = !empty($_GET['to']) ? $_GET['to'] : null;
        if ($from && $to && $from > $to) {
            http_response_code(422);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'From Date cannot be greater than To Date.']);
            return;
        }
        try {
            $book = Ledger::getLedgerBook($id, $from, $to, $_GET);
            $ledger = $book['ledger'];
            $filename = 'ledger_' . preg_replace('/[^A-Za-z0-9_-]+/', '_', (string)($ledger['ledger_name'] ?? $id)) . '_' . date('Y-m-d') . '.csv';

            header('Content-Type: text/csv; charset=UTF-8');
            header('Content-Disposition: attachment; filename="' . $filename . '"');
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Date', 'Voucher Type', 'Voucher No', 'Particulars', 'Debit (INR)', 'Credit (INR)', 'Balance (INR)', 'Type', 'Gold Fine Dr (g)', 'Gold Fine Cr (g)', 'Silver Fine Dr (g)', 'Silver Fine Cr (g)']);
            foreach ($book['entries'] as $r) {
                fputcsv($out, [
                    $r['posting_date'] ?? '',
                    $r['voucher_type'] ?? '',
                    $r['reference_no'] ?? '',
                    $r['narration'] ?? '',
                    $r['debit'] ?? 0,
                    $r['credit'] ?? 0,
                    $r['running_balance'] ?? 0,
                    $r['balance_type'] ?? '',
                    $r['gold_fine_dr'] ?? 0,
                    $r['gold_fine_cr'] ?? 0,
                    $r['silver_fine_dr'] ?? 0,
                    $r['silver_fine_cr'] ?? 0,
                ]);
            }
            fclose($out);
            exit;
        } catch (\Exception $e) {
            $code = $e->getMessage() === 'Ledger not found' ? 404 : 500;
            http_response_code($code);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

=======
>>>>>>> eac122bc8e0043209ff16a92f5fc149d9b9fce1d
    public static function book(int $id = 0): void {
        if (!$id) $id = (int)($_GET['id'] ?? 0);
        $from = !empty($_GET['from']) ? $_GET['from'] : null;
        $to = !empty($_GET['to']) ? $_GET['to'] : null;
        if (!$id) { http_response_code(400); echo json_encode(['success' => false, 'message' => 'ID required']); return; }
        if ($from && $to && $from > $to) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => 'From Date cannot be greater than To Date.']);
            return;
        }
        try {
            echo json_encode(['success' => true, 'data' => Ledger::getLedgerBook($id, $from, $to, $_GET)]);
        } catch (\Exception $e) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}
