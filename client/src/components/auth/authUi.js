// client/src/components/auth/authUi.js
// Shared look for the login, registration and forgot-password forms (Sailor style)
import { useCallback, useEffect, useState } from "react";

export const authInput =
  "h-14 w-full rounded border border-gray-300 bg-white px-5 text-base outline-none transition placeholder:text-gray-500 focus:border-ink focus:ring-2 focus:ring-ink/10";

export const authButton =
  "flex h-14 w-full items-center justify-center rounded bg-ink text-base font-bold uppercase tracking-wide text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60";

export const codeInput =
  "h-14 w-full rounded border border-gray-300 bg-white px-5 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-ink focus:ring-2 focus:ring-ink/10";

// Keeps only digits, max 6 (works for codes pasted from SMS too)
export const cleanCode = (value) => value.replace(/\D/g, "").slice(0, 6);

// Countdown for "send the code again". Returns [secondsLeft, start(seconds)].
export function useCountdown() {
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!endAt) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endAt) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
  }, [endAt]);

  const start = useCallback((seconds) => {
    const current = Date.now();
    setNow(current);
    setEndAt(current + seconds * 1000);
  }, []);

  return [Math.max(0, Math.ceil((endAt - now) / 1000)), start];
}
