<?php

declare(strict_types=1);

namespace Shop;

/** The bot answered and refused the request. */
final class MirzaRejected extends \RuntimeException
{
}

/** No usable answer: the request may or may not have taken effect. */
final class MirzaUnreachable extends \RuntimeException
{
}

/** Client for the bot's admin API. Its token gives full control over the bot. */
class Mirza
{
    public function __construct(private string $baseUrl, private string $token)
    {
    }

    private function call(string $method, string $path, string $action, array $params = []): array
    {
        $curl = curl_init(rtrim($this->baseUrl, '/') . '/' . $path);
        curl_setopt_array($curl, [
            // The bot reads its parameters from a JSON body even on GET.
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_POSTFIELDS => json_encode(['actions' => $action] + $params, JSON_THROW_ON_ERROR),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Token: ' . $this->token],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => 60,
        ]);
        $body = curl_exec($curl);
        $reply = is_string($body) ? json_decode($body, true) : null;
        if (!is_array($reply) || !array_key_exists('status', $reply)) {
            $reason = curl_error($curl) ?: 'HTTP ' . curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
            throw new MirzaUnreachable("$path/$action: $reason");
        }
        if ($reply['status'] !== true) {
            throw new MirzaRejected("$path/$action: " . ($reply['msg'] ?? 'no message'));
        }
        return is_array($reply['obj'] ?? null) ? $reply['obj'] : [];
    }

    public function products(): array
    {
        return $this->call('GET', 'product.php', 'products', ['limit' => 1000])['products'];
    }

    public function panels(): array
    {
        return $this->call('GET', 'panels.php', 'panels', ['limit' => 1000])['panels'];
    }

    public function userById(string $chatId): ?array
    {
        return $this->call('GET', 'users.php', 'user', ['chat_id' => $chatId])['users'][0] ?? null;
    }

    public function userByUsername(string $username): ?array
    {
        $users = $this->call('GET', 'users.php', 'users', ['q' => $username, 'limit' => 1000])['users'];
        foreach ($users as $user) {
            if (strcasecmp((string) $user['username'], $username) === 0) {
                return $user;
            }
        }
        return null;
    }

    public function sendMessage(string $chatId, string $text): void
    {
        $this->call('POST', 'users.php', 'send_message', ['chat_id' => $chatId, 'text' => $text]);
    }

    /** `q` is a substring search in the bot, so callers pick the exact matches. */
    private function searchInvoices(string $q): array
    {
        return $this->call('GET', 'invoice.php', 'invoices', ['q' => $q, 'limit' => 1000])['invoices'];
    }

    public function invoicesOf(string $chatId): array
    {
        return array_values(array_filter(
            $this->searchInvoices($chatId),
            fn (array $row) => (string) $row['id_user'] === $chatId,
        ));
    }

    public function invoiceByServiceUsername(string $username): ?array
    {
        foreach ($this->searchInvoices($username) as $row) {
            if ($row['username'] === $username) {
                return $row;
            }
        }
        return null;
    }

    public function invoice(string $id): array
    {
        return $this->call('GET', 'invoice.php', 'invoice', ['id_invoice' => $id]);
    }

    /** Creates the VPN account and its invoice. Does not touch the customer's wallet. */
    public function addInvoice(string $chatId, string $username, string $productCode, string $panelCode): void
    {
        $this->call('POST', 'invoice.php', 'invoice_add', [
            'chat_id' => $chatId,
            'username' => $username,
            'code_product' => $productCode,
            'location_code' => $panelCode,
        ]);
    }

    /** Not idempotent: calling it twice extends the service twice. */
    public function extendInvoice(string $id, int $volumeGb, int $days): void
    {
        $this->call('POST', 'invoice.php', 'extend_service_admin', [
            'id_invoice' => $id,
            'volume_service' => $volumeGb,
            'time_service' => $days,
        ]);
    }
}
