# shop

Website sales and renewals on top of the Mirza bot's admin API. Products, prices,
customers and services live in the bot; this function takes the payment and then
asks the bot to create or extend the service. Orders and logins are kept in the
`shop_*` tables, which only this function can read.

## Secrets

| Name | Required | Value |
| --- | --- | --- |
| `MIRZA_API_URL` | yes | `https://<bot domain>/api` |
| `MIRZA_API_TOKEN` | yes | The API token from the bot's settings menu. It gives full control over the bot. |
| `ZARINPAL_MERCHANT_ID` | yes | Zarinpal merchant ID |
| `SHOP_SITE_URL` | yes | `https://bnets.co` |
| `SHOP_GUEST_CHAT_ID` | no | Telegram ID of an account that has started the bot. It holds the services bought without Telegram. Leave it out to require Telegram login. |
| `SHOP_ADMIN_CHAT_ID` | no | Telegram ID that is told about each sale, and about paid orders that could not be delivered. |
| `ZARINPAL_BASE_URL` | no | `https://sandbox.zarinpal.com` for test payments |

## Tests

```sh
deno test --allow-net supabase/functions/shop
```
