// The only file that reads process.env. EXPO_PUBLIC_ values are built into the app, so nothing secret goes here.
export const config = {
  apiBase: (process.env.EXPO_PUBLIC_API_BASE ?? 'http://localhost:8000/api').replace(/\/$/, ''),
} as const;
