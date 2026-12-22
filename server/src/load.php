<?php

declare(strict_types=1);

foreach (['Mirza', 'Zarinpal', 'Store', 'Catalog', 'Shop'] as $file) {
    require_once __DIR__ . "/$file.php";
}
