import React, { createContext, useContext, useState, useEffect } from "react";

const SessionContext = createContext();

export const SessionProvider = ({ children, user }) => {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  const fetchSessions = async () => {
    if (!token) return;
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/sessions/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        const active = data.find((s) => s.is_active) || data[0];
        setActiveSession(active);

        const savedSessionId = localStorage.getItem("selectedSessionId");
        if (savedSessionId && (user?.role === "admin" || user?.role === "accountant")) {
          const match = data.find((s) => s.id === parseInt(savedSessionId));
          if (match) {
            setSelectedSessionId(match.id);
          } else if (active) {
            setSelectedSessionId(active.id);
          }
        } else if (active) {
          setSelectedSessionId(active.id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, [user]);

  const switchSession = (sessionId) => {
    const sId = parseInt(sessionId);
    if (user?.role !== "admin" && user?.role !== "accountant") {
      return;
    }
    const target = sessions.find((s) => s.id === sId);
    if (target) {
      setSelectedSessionId(target.id);
      localStorage.setItem("selectedSessionId", target.id.toString());
    }
  };

  const getHeaders = (extraHeaders = {}) => {
    const headers = {
      Authorization: `Bearer ${token}`,
      ...extraHeaders,
    };
    if (selectedSessionId && (user?.role === "admin" || user?.role === "accountant")) {
      headers["X-Session-Id"] = selectedSessionId.toString();
    }
    return headers;
  };

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || activeSession;

  return (
    <SessionContext.Provider
      value={{
        sessions,
        activeSession,
        selectedSessionId,
        selectedSession,
        switchSession,
        getHeaders,
        refreshSessions: fetchSessions,
        loading,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => useContext(SessionContext);
