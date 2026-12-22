<?php

// Checks the settings against the bot. It only reads.
declare(strict_types=1);

use Shop\Catalog;
use Shop\Mirza;

require __DIR__ . '/src/load.php';

$config = require $argv[1] ?? '/etc/bnets-shop.php';
$mirza = new Mirza($config['mirza_api_url'], $config['mirza_api_token']);
try {
    $catalog = Catalog::build($mirza->products(), $mirza->panels());
    $mirza->invoicesOf('0');
    foreach (['admin_chat_id', 'guest_chat_id'] as $key) {
        if ($config[$key] && !$mirza->userById($config[$key])) {
            echo "WARNING: the bot does not know $key {$config[$key]}. Start the bot from that account.\n";
        }
    }
} catch (Throwable $error) {
    echo "FAILED: {$error->getMessage()}\n";
    exit(1);
}
printf("OK: the bot answers. Plans for sale: %d, locations: %d\n", count($catalog['products']), count($catalog['locations']));
foreach ($catalog['products'] as $product) {
    printf("  %s: %s toman\n", $product['name'], number_format($product['priceToman']));
}
