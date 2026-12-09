// client/src/context/AuthContext.jsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, authStore } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authStore.readUser());

  const saveSession = useCallback((data, remember) => {
    authStore.save(data.token, data.user, remember);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    authStore.clear();
    setUser(null);
  }, []);

  // On page load, refresh name/role from the server.
  // If the token is no longer valid (password changed, access turned off), log out quietly.
  useEffect(() => {
    if (!authStore.token()) return;
    let ignore = false;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (ignore) return;
        authStore.saveUser(data.user);
        setUser(data.user);
      })
      .catch((err) => {
        if (!ignore && err.response?.status === 401) logout();
      });
    return () => {
      ignore = true;
    };
  }, [logout]);

  // identifier = email or phone number
  const login = async (identifier, password, remember = true) => {
    const { data } = await api.post("/auth/login", { identifier, password });
    return saveSession(data, remember);
  };

  // Registration step 1: sends a code to the phone. Returns { phone, resendIn, devCode? }
  const startRegister = async ({ phone, email, password }) => {
    const { data } = await api.post("/auth/register", {
      phone,
      email,
      password,
    });
    return data;
  };

  // Registration step 2: checks the code, creates the account and logs in
  const verifyRegister = async (phone, code) => {
    const { data } = await api.post("/auth/register/verify", { phone, code });
    return saveSession(data, true);
  };

  const forgotPassword = async (identifier) => {
    const { data } = await api.post("/auth/password/forgot", { identifier });
    return data;
  };

  const resetPassword = async ({ identifier, code, password }) => {
    const { data } = await api.post("/auth/password/reset", {
      identifier,
      code,
      password,
    });
    return saveSession(data, true);
  };

  const updateProfile = async (payload) => {
    const { data } = await api.patch("/auth/me", payload);
    authStore.saveUser(data.user);
    setUser(data.user);
    return data.user;
  };

  // The server returns a new token: this device stays logged in, others are logged out
  const changePassword = async (currentPassword, newPassword) => {
    const { data } = await api.post("/auth/change-password", {
      currentPassword,
      newPassword,
    });
    return saveSession(data, authStore.isRemembered());
  };

  const role = user?.role;
  const value = {
    user,
    isAdmin: role === "admin", // the shop owner: sees everything
    isStaff: role === "staff", // employee: orders, stock, products
    isPanelUser: role === "admin" || role === "staff",
    isCustomer: role === "customer",
    login,
    startRegister,
    verifyRegister,
    forgotPassword,
    resetPassword,
    updateProfile,
    changePassword,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

// Where each role lands after login
// eslint-disable-next-line react-refresh/only-export-components
export const homeFor = (user) =>
  user?.role === "admin" || user?.role === "staff" ? "/admin" : "/";
