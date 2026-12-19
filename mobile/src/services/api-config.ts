// Expo inlines this public URL at bundle time. Never put credentials in an EXPO_PUBLIC_ value.
export const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
