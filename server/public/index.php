<?php

declare(strict_types=1);

use Shop\Mirza;
use Shop\Shop;
use Shop\ShopError;
use Shop\Store;
use Shop\Zarinpal;

require __DIR__ . '/../src/load.php';

ini_set('display_errors', '0');
// Finish an order that has started even if the customer closes the page.
ignore_user_abort(true);
set_time_limit(300);

function reply(array $body, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

// The website is on another domain. There are no cookies, so any origin may ask.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $input = json_decode((string) file_get_contents('php://input'), true);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !is_array($input)) {
        throw new ShopError('bad_request');
    }
    $config = require getenv('BNETS_SHOP_CONFIG') ?: '/etc/bnets-shop.php';
    $shop = new Shop(
        new Mirza($config['mirza_api_url'], $config['mirza_api_token']),
        new Zarinpal($config['zarinpal_merchant_id'], $config['zarinpal_base_url']),
        new Store($config['database']),
        rtrim($config['site_url'], '/'),
        $config['guest_chat_id'] ?: null,
        $config['admin_chat_id'] ?: null,
    );
    reply($shop->handle($input, $_SERVER[$config['ip_header']] ?? $_SERVER['REMOTE_ADDR']));
} catch (ShopError $error) {
    reply(['error' => $error->getMessage()], $error->httpStatus);
} catch (Throwable $error) {
    error_log("shop: $error");
    reply(['error' => 'upstream'], 502);
}
