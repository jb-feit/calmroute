# CalmRoute

Routes that avoid motion sickness, plus a live ride monitor. One Expo codebase for iOS, Android and web.

## Setup
1. Create a fresh Expo app, then copy this folder's contents over it (App.js, app.json, .env, src/):
   npx create-expo-app calmroute
   cd calmroute
2. Install dependencies:
   npx expo install react-native-maps react-native-web react-dom @expo/metro-runtime expo-sensors expo-haptics expo-location @react-native-async-storage/async-storage
3. Google Cloud: enable Directions API, Elevation API, Maps JavaScript API, Maps SDK for Android, Maps SDK for iOS.
4. Put your key in .env and in app.json (the native map SDKs need it written there).
5. Run:
   Web:    npx expo start --web
   Phones: npx expo run:ios   /   npx expo run:android   (Expo Go will not work)

## Where your ML goes
- Road risk: predictRisk() in src/core/riskModel.js
- Live sensor risk: predictFromSensors() in src/core/sensorModel.js

## Layout
- src/core/  shared logic, no UI (risk model, route candidates, profile, sensors, hooks)
- src/ui/    screens and components (RouteMap has .native.js and .web.js versions)
- src/web/   web-only Google Maps loader

## Models, accounts and privacy (added)
- `src/models/*.json`: trained sensor and road models (from `../backend`, run `./scripts/build_models.sh`). Newer models are downloaded from the backend when signed in.
- `src/core/sensorFeatures.js`, `treeModel.js`, `roadFeatures.js`: on-device feature extraction and model evaluation. `node scripts/parity.mjs` checks they match Python.
- `src/core/api.js`, `sync.js`, `consent.js`, `windowLog.js`, `ui/SignIn.js`, `ui/PrivacyCard.js`: optional Google sign-in, backup, and opt-in sharing. Everything is off until the rider turns it on.
- Extra packages: `npx expo install expo-auth-session expo-web-browser expo-crypto`
- `.env`: copy `.env.example` (adds `EXPO_PUBLIC_API_URL` and the Google client IDs). Restrict the Maps key: `EXPO_PUBLIC_*` values are bundled into the app.
