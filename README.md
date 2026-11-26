# CalmRoute

CalmRoute plans routes and monitors motion using experimental trained models served by the backend API.

## Run locally

1. Start the model API as described in [backend/README.md](../../backend/README.md).
2. Copy `.env.example` to `.env`. Set `EXPO_PUBLIC_GOOGLE_MAPS_KEY` and `EXPO_PUBLIC_API_URL`.
   - Web on the same computer: `http://localhost:8000`
   - Physical phone: use the computer's LAN IP, for example `http://192.168.1.20:8000`
3. Enable Google Directions API and Maps JavaScript API for web. Native builds also require Maps SDK keys in `app.json`.
4. Run the app:

```powershell
npx expo start --web
```

For a native development build, use `npx expo run:android` or `npx expo run:ios`; Expo Go is not supported.

## Model flow

- Route options are fetched from Google Maps. The app sends route-segment features (not coordinates) to the backend road model, then ranks predicted risks for Fastest, Balanced, and Calmest.
- The app sends each five-second phone-motion window to the backend sensor model. The client keeps the returned rolling context for the next prediction.
- The backend does not persist prediction requests. Sensor readings are sent to the configured model API.
- Both models are experimental and currently trained on synthetic data; real-world accuracy has not been established.

## Layout

- `src/core/` contains route planning, model API calls, sensor handling, and shared logic.
- `src/ui/` contains the app components.
- `src/web/` contains the web-only Google Maps loader.
