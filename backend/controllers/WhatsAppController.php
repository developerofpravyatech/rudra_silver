<?php
namespace Controllers;

use Helpers\Response;
use Services\WhatsAppService;
use Exception;

class WhatsAppController {
    private static ?WhatsAppService $svc = null;

    private static function service(): WhatsAppService {
        if (self::$svc === null) self::$svc = new WhatsAppService();
        return self::$svc;
    }

    public static function status(): void {
        try {
            Response::json(self::service()->getStatus());
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function qr(): void {
        try {
            $s = self::service()->getStatus();
            Response::json(['qr' => $s['qr'] ?? null, 'status' => $s['status'], 'connected' => $s['connected']]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function test(): void {
        try {
            Response::json(self::service()->getStatus());
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function disconnect(): void {
        try {
            Response::json(self::service()->disconnect());
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function send(): void {
        try {
            $body = json_decode(file_get_contents('php://input'), true) ?: [];
            $to = $body['to'] ?? '';
            $message = $body['message'] ?? '';
            if (trim((string)$to) === '') Response::error('Recipient number is required.', 422);
            if (trim((string)$message) === '') Response::error('Message is required.', 422);
            Response::json(self::service()->sendMessage($to, $message));
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function shareDocument(): void {
        try {
            $body = json_decode(file_get_contents('php://input'), true) ?: [];
            $to = $body['to'] ?? '';
            if (trim((string)$to) === '') Response::error('Recipient number is required.', 422);
            $pdfBuffer = $body['pdfBase64'] ?? null;
            $filePath = null;
            if (!empty($pdfBuffer) && is_string($pdfBuffer)) {
                if (str_contains($pdfBuffer, ';base64,')) {
                    $pdfBuffer = explode(';base64,', $pdfBuffer, 2)[1];
                }
                $decoded = base64_decode($pdfBuffer, true);
                if ($decoded !== false && $decoded !== '') {
                    $filePath = tempnam(sys_get_temp_dir(), 'wadoc');
                    file_put_contents($filePath, $decoded);
                }
            }
            $res = self::service()->sendDocument([
                'to'       => $to,
                'message'  => $body['message'] ?? '',
                'pdfBuffer'=> ($filePath !== null) ? $pdfBuffer : null,
                'filePath' => $filePath,
                'fileName' => $body['fileName'] ?? 'Document.pdf',
            ]);
            if ($filePath && file_exists($filePath)) @unlink($filePath);
            Response::json($res);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    public static function config(): void {
        try {
            $body = json_decode(file_get_contents('php://input'), true) ?: [];
            $updates = [];
            foreach (['panelUrl', 'apiKey', 'enabled', 'phone'] as $k) {
                if (array_key_exists($k, $body)) $updates[$k] = $body[$k];
            }
            $svc = self::service();
            $svc->saveConfig($updates);
            Response::json($svc->getConfig());
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }
}