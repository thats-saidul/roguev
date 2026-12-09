// client/src/lib/api.js
import axios from "axios";
import i18n from "../i18n";

export const TOKEN_KEY = "roguev_token";
export const USER_KEY = "roguev_user";

// "Keep me logged in" ticked  -> localStorage (stays after the browser is closed)
// not ticked                  -> sessionStorage (cleared when the browser is closed)
function safeGet(store, key) {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

export const authStore = {
  token() {
    return (
      safeGet(localStorage, TOKEN_KEY) || safeGet(sessionStorage, TOKEN_KEY)
    );
  },
  isRemembered() {
    return Boolean(safeGet(localStorage, TOKEN_KEY));
  },
  readUser() {
    try {
      const raw =
        safeGet(localStorage, USER_KEY) || safeGet(sessionStorage, USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  save(token, user, remember) {
    this.clear();
    const store = remember ? localStorage : sessionStorage;
    store.setItem(TOKEN_KEY, token);
    store.setItem(USER_KEY, JSON.stringify(user));
  },
  saveUser(user) {
    const store = this.isRemembered() ? localStorage : sessionStorage;
    store.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    for (const store of [localStorage, sessionStorage]) {
      try {
        store.removeItem(TOKEN_KEY);
        store.removeItem(USER_KEY);
      } catch {
        /* storage not available */
      }
    }
  },
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = authStore.token();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token expired, password changed elsewhere or account turned off (401): log out and go to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || "";
    // Login forms show their own error; AuthContext handles /auth/me itself
    if (err.response?.status === 401 && !url.startsWith("/auth/")) {
      authStore.clear();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

// Turns any API error into one readable message
export function errorMessage(err) {
  if (!err?.response) return i18n.t("errors.network");
  const data = err.response.data;
  if (data?.details) {
    const first = Object.values(data.details).flat()[0];
    if (first) return first;
  }
  return data?.message || i18n.t("errors.generic");
}

// Field-by-field server errors, e.g. { email: "This email is already used..." }
export function fieldErrors(err) {
  const details = err?.response?.data?.details || {};
  return Object.fromEntries(
    Object.entries(details).map(([key, list]) => [key, [].concat(list)[0]]),
  );
}

// Downloads a file (CSV export) with the login token
export async function downloadFile(url, filename) {
  const res = await api.get(url, { responseType: "blob" });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}
