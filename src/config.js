// One key via .env (Expo exposes EXPO_PUBLIC_* to the app).
// In Google Cloud, create separate restricted keys per platform for production.
export const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY;
