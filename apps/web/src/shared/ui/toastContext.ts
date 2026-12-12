import { createContext, useContext } from 'react';

export interface ToastApi {
  /** Confirmation of a completed action, auto-dismissed. */
  success: (text: string) => void;
  /** Problem report; stays a little longer and is announced assertively. */
  error: (text: string) => void;
}

/** Provided by ToastProvider (Toast.tsx); kept here so components hot-reload cleanly. */
export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return api;
}
