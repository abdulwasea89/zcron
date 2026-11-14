# Connect Instagram, Messenger, and Telegram to the shared inbox

This runbook connects three social channels to the staff inbox (**Settings → Inbox channels**). A gym owner performs every step; Acron never creates provider accounts or tokens itself.

Each provider contract below was checked against the provider's official documentation on 2026-11-14. See [Sources](#sources).

## Before you start (once per deployment)

1. Set `INBOX_ENCRYPTION_KEY` in the backend environment to a Fernet key. Saved provider tokens are encrypted with it.

   ```bash
   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

2. Set `INBOX_PUBLIC_WEBHOOK_BASE_URL` to the public HTTPS origin of the API, such as `https://api.example.com`.
   - Meta requires HTTPS with a valid certificate; self-signed certificates are rejected.
   - Telegram delivers webhooks only to ports 443, 80, 88, or 8443. Acron refuses to connect Telegram on any other port.
3. Restart the backend. Connecting an inbound channel fails with a clear message until both values are set.

To test from a development machine, expose the local API through an HTTPS tunnel on port 443, and use the tunnel's address as `INBOX_PUBLIC_WEBHOOK_BASE_URL`. Providers cannot reach `localhost`.

## Telegram

**What you need:** a Telegram account.

1. In Telegram, open **@BotFather**, send `/newbot`, and follow the prompts.
2. Copy the bot token that BotFather returns.
3. In Acron, open **Settings → Inbox channels → Telegram → Connect**, paste the token, and select **Verify and connect**.

Acron then:

- calls `getMe` to confirm that the token belongs to a bot, and shows **Connected as @YourBot**;
- calls `setWebhook` with a random `secret_token`, so every update must carry a matching `X-Telegram-Bot-Api-Secret-Token` header.

There is no webhook URL to copy. Disconnecting calls `deleteWebhook`.

**Verify:** message the bot from a personal Telegram account. The message appears in the inbox, and you receive one automatic acknowledgement. Reply from the inbox and confirm it arrives.

## Facebook Messenger

**What you need:** a Facebook Page for the gym, and a Meta developer app with the Messenger product added.

1. In the [Meta App Dashboard](https://developers.facebook.com/apps), open your app and add **Messenger**.
2. Generate a **Page access token** for the gym's Page. The token needs `pages_messaging` and `pages_manage_metadata`; add `leads_retrieval` if you capture lead ads.
3. Copy the app secret from **App settings → Basic**.
4. Choose a webhook verify token: any random string you keep private.
5. In Acron, open **Settings → Inbox channels → Facebook Messenger → Connect**. Enter the Page ID, the Page access token, the app secret, and your verify token, then select **Verify and connect**.
   - Acron confirms the Page with `GET /{PAGE-ID}` and subscribes it with `POST /{PAGE-ID}/subscribed_apps` (`messages`, plus `leadgen` when lead form IDs are listed).
   - A permission problem returns a message that names the missing permission.
6. Copy the **Provider webhook URL** that Acron shows after connecting.
7. In the App Dashboard, open **Messenger → Webhooks**. Paste the URL as the **Callback URL**, enter the same verify token, select **Verify and save**, and subscribe to the `messages` field.

**Verify:** send the Page a message from a personal Facebook account. It appears in the inbox, and the sender receives one automatic acknowledgement. Reply from the inbox within 24 hours.

## Instagram

Acron uses the **Instagram API with Instagram Login**, which does not require a Facebook Page.

**What you need:** an Instagram professional (Business or Creator) account, and a Meta developer app with the Instagram product.

1. In the App Dashboard, open **Instagram → API setup with Instagram login**.
2. Add the gym's Instagram account and generate a long-lived **Instagram User access token**. It needs `instagram_business_basic` and `instagram_business_manage_messages`.
3. Copy the **Instagram app secret** shown under **Business login settings**.
4. Choose a webhook verify token: any random string you keep private.
5. In Acron, open **Settings → Inbox channels → Instagram Messaging → Connect**. Enter the access token, the Instagram app secret, and your verify token, then select **Verify and connect**. Leave the account ID blank.
   - Acron reads the account with `GET /me?fields=user_id,username`, shows **Connected as @handle**, and subscribes it with `POST /me/subscribed_apps` (`messages`).
6. Copy the **Provider webhook URL** that Acron shows.
7. In the App Dashboard, open **Instagram → API setup with Instagram login → Configure webhooks**. Paste the URL, enter the same verify token, verify, and subscribe to `messages`.
**Verify:** send the gym account a DM from a personal Instagram account. It appears in the inbox, and the sender receives one automatic acknowledgement.

If messages do not arrive and the API logs show HTTP 403 for `/meta/instagram`, the webhook was signed with a different secret. Meta's documentation names both the Instagram app secret and the app's main App Secret (**App settings → Basic**) without saying which one signs Instagram Login webhooks. Reconnect Instagram in Acron with the other secret and send another test DM.

## What to expect after connecting

| Behavior | Instagram | Messenger | Telegram |
| --- | --- | --- | --- |
| Reply window | 24 hours after the person's last message | 24 hours after the person's last message | No window |
| Text limit | 1000 bytes (UTF-8) | No documented limit; keep messages short | 4096 characters |
| First inbound message | One automatic acknowledgement | One automatic acknowledgement | One automatic acknowledgement |
| Duplicate deliveries | Ignored by message ID | Ignored by message ID | Ignored by message ID |
| Signature check | `X-Hub-Signature-256` with the app secret, plus a private URL token | Same | `X-Telegram-Bot-Api-Secret-Token` |

A reply outside the 24-hour window, or a reply sent with an expired token, is marked **Failed** in the inbox with Meta's reason. Retry from the conversation after fixing the cause.

## Maintenance

- Instagram long-lived tokens last 60 days. Acron does not refresh them automatically. Generate a new token and select **Update** on the channel before it expires.
- If Meta reports webhook failures for an hour, it unsubscribes the app from the Page. Select **Update** and reconnect the channel to subscribe it again.
- Before you disconnect a Meta channel, remove the callback URL in the App Dashboard so Meta stops retrying.

## Sources

- Meta, [Send a message (Messenger Platform)](https://developers.facebook.com/documentation/business-messaging/messenger-platform/send-messages)
- Meta, [Webhooks for the Messenger Platform](https://developers.facebook.com/documentation/business-messaging/messenger-platform/webhooks)
- Meta, [Instagram API with Instagram Login: Send messages](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api.md)
- Meta, [Instagram API with Instagram Login: Get started](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started)
- Meta, [Instagram webhooks setup](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup) and [examples](https://developers.facebook.com/documentation/instagram-platform/webhooks/examples)
- Meta, [Graph API versions](https://developers.facebook.com/docs/graph-api/changelog/versions)
- Telegram, [Bot API](https://core.telegram.org/bots/api) and [webhooks guide](https://core.telegram.org/bots/webhooks)
