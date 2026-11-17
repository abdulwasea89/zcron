# Acron mobile app

The Expo / React Native app provides member, staff and owner workflows for the Acron platform. Routes are grouped by role under `src/app/`; shared UI, state and API helpers live in `src/components/`, `src/stores/` and `src/lib/`.

## Run locally

Use Node 24 (`.nvmrc`) and npm. Start a reachable [backend](../backend/README.md), then from this directory:

```bash
npm ci
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `.env` to the API origin reachable from the emulator or phone. `localhost` on a physical device refers to the device itself. The app uses Expo SDK 58 and Expo Router. Native features and Stripe may require a development build; availability depends on the runtime and platform.

## Checks and builds

```bash
npx tsc --noEmit
npm run lint
npx eas-cli build --platform android --profile preview
```

The EAS `preview` profile enables labeled Stripe simulations. They do not create a Stripe account, make a payment or activate a membership. The `production` profile disables these simulations; real payment flows require configured backend and Stripe integrations.

See the [project README](../README.md), [mobile API reference](../docs/mobile-api-reference.md) and [mobile design notes](docs/DESIGN_SYSTEM.md).
