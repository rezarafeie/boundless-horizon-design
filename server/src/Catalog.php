<?php

declare(strict_types=1);

namespace Shop;

final class Catalog
{
    /** Products are defined per customer type in the bot; 'f' is a normal customer. */
    private const RETAIL = 'f';
    private const ALL_LOCATIONS = '/all';
    /** Zarinpal refuses smaller payments. */
    private const MIN_PRICE_TOMAN = 1000;

    /** Picks what a normal customer may buy, without any of the bot's private fields. */
    public static function build(array $products, array $panels): array
    {
        $open = array_values(array_filter($panels, fn (array $panel) => $panel['status'] === 'active'
            && $panel['type'] !== 'Manualsale'
            && in_array($panel['agent'], [self::RETAIL, 'all'], true)));

        $sellable = [];
        foreach ($products as $product) {
            if (
                $product['agent'] !== self::RETAIL
                || ($product['status_product'] ?? '') === 'disable'
                // "First purchase only" offers need the bot's own purchase flow.
                || (string) $product['one_buy_status'] === '1'
                || (int) $product['price_product'] < self::MIN_PRICE_TOMAN
                // Newer bots can count in other units, but renewals are sent in days.
                || ($product['time_unit'] ?? 'day') !== 'day'
            ) {
                continue;
            }
            $hidden = json_decode($product['hide_panel'] ?? '', true) ?: [];
            $locations = array_filter($open, fn (array $panel) => in_array($product['Location'], [$panel['name_panel'], self::ALL_LOCATIONS], true)
                && !in_array($panel['name_panel'], $hidden, true));
            if (!$locations) {
                continue;
            }
            $sellable[] = [
                'code' => $product['code_product'],
                'name' => $product['name_product'],
                'category' => $product['category'] ?: null,
                'note' => $product['note'] ?: null,
                'priceToman' => (int) $product['price_product'],
                'volumeGb' => (int) $product['Volume_constraint'],
                'days' => (int) $product['Service_time'],
                'locations' => array_column($locations, 'code_panel'),
            ];
        }

        $used = array_merge([], ...array_column($sellable, 'locations'));
        $locations = [];
        foreach ($open as $panel) {
            if (in_array($panel['code_panel'], $used, true)) {
                $locations[] = [
                    'code' => $panel['code_panel'],
                    'name' => $panel['name_panel'],
                    // The bot's own renewal switch for this location.
                    'renewable' => ($panel['status_extend'] ?? '') !== 'off_extend',
                ];
            }
        }
        return ['locations' => $locations, 'products' => $sellable];
    }
}
