# Shop API

`api/shop.ts` sells and renews services on the website through the Mirza bot's admin
API. It runs as a Vercel function, because the API token gives full control over the bot
and must never reach the browser.

Products, prices, customers and services live in the bot. Only orders and login codes are
kept here, as small files in the project's private Blob store, so that a payment is never
lost or used twice.

## Settings (Vercel project, Environment Variables)

| Name | Value |
| --- | --- |
| `MIRZA_API_URL` | `https://<bot domain>/api` |
| `MIRZA_API_TOKEN` | API token from the bot's settings |
| `ZARINPAL_MERCHANT_ID` | Zarinpal merchant ID |
| `SHOP_SITE_URL` | Site address customers return to after paying. Default: the project's production domain |
| `SHOP_ADMIN_CHAT_ID` | Optional. Telegram ID that is told about sales and undelivered orders. For sales without Telegram the message has the customer's contact and private order link, which is how support finds a lost service |
| `SHOP_GUEST_CHAT_ID` | Optional. Telegram ID of a bot user that holds services bought without Telegram. Without it, customers must log in with Telegram. The bot sends its expiry notices for all of these services to this account |
| `ZARINPAL_BASE_URL` | Optional. `https://sandbox.zarinpal.com` for test payments |

The Blob store adds its own settings when it is connected to the project. Changed
settings take effect on the next deployment.

An order takes about 3 Blob writes. The Hobby plan includes 2,000 a month and blocks
the store for 30 days beyond that.

## Tests

```sh
npm test
```
