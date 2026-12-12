/** Typed access to Vite environment variables. */
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
