<?php

declare(strict_types=1);

namespace Shop;

class Zarinpal
{
    /** Zarinpal takes rials unless told otherwise; the shop keeps prices in toman. */
    private const RIALS_PER_TOMAN = 10;

    public function __construct(private string $merchantId, private string $baseUrl)
    {
    }

    private function post(string $path, array $body): array
    {
        $curl = curl_init("{$this->baseUrl}/pg/v4/payment/$path.json");
        curl_setopt_array($curl, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode(['merchant_id' => $this->merchantId] + $body, JSON_THROW_ON_ERROR),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => 30,
        ]);
        $reply = json_decode((string) curl_exec($curl), true);
        if (!is_array($reply)) {
            throw new \RuntimeException("Zarinpal $path: " . (curl_error($curl) ?: 'no usable answer'));
        }
        return $reply;
    }

    /** @return array{authority: string, payUrl: string} */
    public function request(int $amountToman, string $description, string $callbackUrl): array
    {
        $reply = $this->post('request', [
            'amount' => $amountToman * self::RIALS_PER_TOMAN,
            'description' => $description,
            'callback_url' => $callbackUrl,
        ]);
        $authority = $reply['data']['authority'] ?? null;
        if (($reply['data']['code'] ?? null) !== 100 || !is_string($authority)) {
            throw new \RuntimeException('Zarinpal request: ' . json_encode($reply['errors'] ?? null));
        }
        return ['authority' => $authority, 'payUrl' => "{$this->baseUrl}/pg/StartPay/$authority"];
    }

    /** Returns the bank reference when the payment went through, or null when it did not. */
    public function verify(string $authority, int $amountToman): ?string
    {
        $reply = $this->post('verify', [
            'authority' => $authority,
            'amount' => $amountToman * self::RIALS_PER_TOMAN,
        ]);
        // 101 means this payment was already verified, for example when an earlier
        // answer was lost on the way back.
        if (in_array($reply['data']['code'] ?? null, [100, 101], true)) {
            return (string) ($reply['data']['ref_id'] ?? '');
        }
        return null;
    }
}
