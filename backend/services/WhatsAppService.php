<?php
namespace Services;

use Config\Config;

class WhatsAppService {
    private array $config;
    private string $defaultCountryCode;
    private string $configFile;

    public function __construct() {
        Config::load();
        $this->defaultCountryCode = Config::get('WHATSAPP_DEFAULT_COUNTRY_CODE', '91');
        $this->configFile = dirname(__DIR__) . '/whatsapp_config.json';
        $this->config = $this->loadConfig();
    }

    private function loadConfig(): array {
        $defaultUrl = Config::get('WHATSAPP_PANEL_URL', 'https://wp.gujdoc.com');
        $defaultApiKey = Config::get('WHATSAPP_API_KEY', '');
        $parsed = [];
        if (file_exists($this->configFile)) {
            $json = file_get_contents($this->configFile);
            $parsed = json_decode($json, true) ?: [];
        }
        $enabledEnv = Config::get('WHATSAPP_ENABLED', null);
        return [
            'enabled'  => $enabledEnv !== null ? ($enabledEnv === 'true' || $enabledEnv === true) : ($parsed['enabled'] ?? true),
            'panelUrl' => rtrim(Config::get('WHATSAPP_PANEL_URL', $parsed['panelUrl'] ?? $defaultUrl), '/'),
            'apiKey'   => Config::get('WHATSAPP_API_KEY', $parsed['apiKey'] ?? $defaultApiKey),
            'phone'    => $parsed['phone'] ?? '',
            'connected'=> $parsed['connected'] ?? false,
        ];
    }

    public function saveConfig(array $updates): array {
        $this->config = array_merge($this->config, $updates);
        if (!empty($this->config['panelUrl'])) {
            $this->config['panelUrl'] = rtrim($this->config['panelUrl'], '/');
        }
        file_put_contents($this->configFile, json_encode($this->config, JSON_PRETTY_PRINT), LOCK_EX);
        return $this->config;
    }

    public function getConfig(): array {
        $c = $this->config;
        $c['apiKey'] = $this->maskApiKey($c['apiKey']);
        return $c;
    }

    private function maskApiKey(string $key): string {
        if ($key === '') return '';
        if (strlen($key) <= 8) return '********';
        return substr($key, 0, 4) . '********' . substr($key, -4);
    }

    public function normalizePhone(string $phone): string {
        $digits = preg_replace('/\D/', '', (string)$phone);
        if (str_starts_with($digits, '00')) $digits = substr($digits, 2);
        if (str_starts_with($digits, '0')) $digits = $this->defaultCountryCode . substr($digits, 1);
        if (!str_starts_with($digits, $this->defaultCountryCode) && strlen($digits) === 10) {
            $digits = $this->defaultCountryCode . $digits;
        }
        return $digits;
    }

    private function httpGet(string $url): array {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_TIMEOUT => 30,
        ]);
        $body = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($body === false) throw new \Exception($err ?: 'HTTP request failed');
        return ['code' => $code, 'body' => json_decode($body, true) ?: []];
    }

    public function getStatus(): array {
        $panelUrl = $this->config['panelUrl'];
        $apiKey = $this->config['apiKey'];
        try {
            $res = $this->httpGet($panelUrl . '/api/status?api_key=' . urlencode($apiKey));
            if ($res['code'] >= 200 && $res['code'] < 300) {
                $data = $res['body'];
                $isConnected = ($data['connected'] ?? false) === true || ($data['status'] ?? '') === 'open';
                $phone = $data['phone'] ?? $this->config['phone'];
                $this->saveConfig(['connected' => $isConnected, 'phone' => $phone]);
                return [
                    'connected' => $isConnected,
                    'status'    => $isConnected ? 'open' : (($data['status'] ?? '') === 'qr' ? 'qr' : 'disconnected'),
                    'phone'     => $phone,
                    'panelUrl'  => $panelUrl,
                    'apiKey'    => $this->maskApiKey($apiKey),
                    'qr'        => $data['qr'] ?? null,
                    'message'   => $isConnected
                        ? 'WhatsApp Gateway is connected and ready to send messages.'
                        : 'WhatsApp is not connected. Please scan the QR code in your WhatsApp Gateway.',
                ];
            }
        } catch (\Throwable $e) {
            error_log('[WhatsAppService] Status check failed: ' . $e->getMessage());
        }
        return [
            'connected' => false,
            'status'    => 'disconnected',
            'phone'     => $this->config['phone'],
            'panelUrl'  => $panelUrl,
            'apiKey'    => $this->maskApiKey($apiKey),
            'message'   => 'Could not reach WhatsApp Gateway.',
        ];
    }

    public function sendMessage(string $to, string $message): array {
        $normalized = $this->normalizePhone($to);
        if (strlen($normalized) < 8) return ['success' => false, 'message' => 'Invalid recipient phone number.'];
        if (trim($message) === '') return ['success' => false, 'message' => 'Message cannot be empty.'];
        $panelUrl = $this->config['panelUrl'];
        $apiKey = $this->config['apiKey'];
        try {
            $url = $panelUrl . '/api/send?to=' . urlencode($normalized) . '&message=' . urlencode(trim($message)) . '&api_key=' . urlencode($apiKey);
            $res = $this->httpGet($url);
            $data = $res['body'];
            if ($res['code'] >= 200 && $res['code'] < 300 && ($data['status'] ?? '') === 'sent') {
                return ['success' => true, 'message' => 'Message sent successfully via WhatsApp!', 'data' => $data];
            }
            return ['success' => false, 'message' => $data['error'] ?? ('Send failed with HTTP ' . $res['code']), 'data' => $data];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => $e->getMessage() ?: 'Failed to dispatch WhatsApp message.'];
        }
    }

    public function sendDocument(array $params): array {
        $normalized = $this->normalizePhone($params['to'] ?? '');
        if (strlen($normalized) < 8) return ['success' => false, 'message' => 'Invalid recipient phone number.'];
        $pdfBuffer = $params['pdfBuffer'] ?? null;
        if (empty($pdfBuffer)) {
            return $this->sendMessage($params['to'], $params['message'] ?? '');
        }
        $panelUrl = $this->config['panelUrl'];
        $apiKey = $this->config['apiKey'];
        try {
            $ch = curl_init($panelUrl . '/bulk-send?api_key=' . urlencode($apiKey));
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 60,
                CURLOPT_HTTPHEADER => ['x-api-key: ' . $apiKey],
            ]);
            $filePath = $params['filePath'] ?? '';
            $fileName = $params['fileName'] ?? 'Document.pdf';
            $post = [
                'numbers'   => $normalized,
                'message'   => $params['message'] ?? '',
                'attachment'=> new \CURLFile($filePath, 'application/pdf', $fileName),
            ];
            curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
            $body = curl_exec($ch);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err = curl_error($ch);
            curl_close($ch);
            if ($body === false) throw new \Exception($err ?: 'HTTP request failed');
            $data = json_decode($body, true) ?: [];
            if ($code >= 200 && $code < 300 && in_array(($data['status'] ?? ''), ['started', 'sent'], true)) {
                return ['success' => true, 'message' => 'PDF document and message dispatched successfully via WhatsApp!', 'data' => $data];
            }
            return ['success' => false, 'message' => $data['error'] ?? ('Document send failed with HTTP ' . $code), 'data' => $data];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => $e->getMessage() ?: 'Failed to dispatch document via WhatsApp.'];
        }
    }

    public function disconnect(): array {
        $panelUrl = $this->config['panelUrl'];
        try {
            $email = Config::get('WHATSAPP_PANEL_EMAIL', '');
            $password = Config::get('WHATSAPP_PANEL_PASSWORD', '');
            $ch = curl_init($panelUrl . '/auth/login');
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HEADER => true,
                CURLOPT_TIMEOUT => 30,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                CURLOPT_POSTFIELDS => json_encode(['email' => $email, 'password' => $password]),
            ]);
            $resp = curl_exec($ch);
            $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
            $headers = substr($resp, 0, $headerSize);
            curl_close($ch);
            $cookie = '';
            if (preg_match('/set-cookie:\s*([^\r\n]+)/i', $headers, $m)) $cookie = $m[1];

            $ch2 = curl_init($panelUrl . '/api/wa/logout');
            curl_setopt_array($ch2, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 30,
                CURLOPT_HTTPHEADER => $cookie ? ['Cookie: ' . $cookie] : [],
            ]);
            curl_exec($ch2);
            curl_close($ch2);

            $this->saveConfig(['connected' => false]);
            return ['success' => true, 'message' => 'WhatsApp session disconnected. Ready for new QR scan.'];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => $e->getMessage() ?: 'Disconnect failed'];
        }
    }
}