// client/src/lib/api.js
import axios from "axios";
import i18n from "../i18n";

export const TOKEN_KEY = "roguev_token";
export const USER_KEY = "roguev_user";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// When the token has expired (401), log out and go to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || "";
    if (err.response?.status === 401 && !url.startsWith("/auth/")) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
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
