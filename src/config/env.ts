export const ENV = {
  API_BASE_URL:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
    'http://localhost:8000/api/v1',
  APP_NAME: 'HR Hub',
} as const;
