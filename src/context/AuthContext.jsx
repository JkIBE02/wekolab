import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // initialize from localStorage if present
  const [user, setUserState] = useState(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // setter that keeps localStorage + state in sync
  const setUser = useCallback((u) => {
    try {
      if (u) {
        localStorage.setItem("user", JSON.stringify(u));
      } else {
        localStorage.removeItem("user");
      }
    } catch (err) {
      console.error("AuthContext: error writing user to localStorage", err);
    }
    setUserState(u);
  }, []);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        return null;
      }
      const res = await axios.get("http://localhost:5000/api/users/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fetchedUser = res.data?.user || res.data;
      console.log("AuthContext: fetchUser ->", fetchedUser);
      setUser(fetchedUser || null);
      return fetchedUser;
    } catch (err) {
      console.error("AuthContext: fetchUser error", err);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  // Run on mount
  useEffect(() => {
    // if token exists, fetch fresh user. Otherwise keep whatever is in localStorage
    const token = localStorage.getItem("token");
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }

    // Sync when other tabs change localStorage
    const onStorage = (e) => {
      if (e.key === "user" || e.key === "token") {
        // read local copy and update quickly, then re-fetch to be safe
        try {
          const raw = localStorage.getItem("user");
          setUserState(raw ? JSON.parse(raw) : null);
        } catch {
          setUserState(null);
        }
        // ensure fresh from server if token present
        if (localStorage.getItem("token")) fetchUser();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [fetchUser, setUser]);

  // login: save token and user to state + localStorage and re-fetch to confirm
  const login = async (token, userData) => {
    try {
      localStorage.setItem("token", token);
      setUser(userData || null); // immediate
      // fetch backend to ensure canonical user
      await fetchUser();
      // trigger storage event across tabs
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error("AuthContext.login error", err);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    window.dispatchEvent(new Event("storage"));
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading, fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
