import React, { useState } from "react";
import InterviewRoom from "./InterviewRoom";

const API_BASE = import.meta.env.DEV
  ? "http://localhost:4000"
  : "";

export default function App() {
  const path = window.location.pathname;

  if (path.startsWith("/session/")) {
    const id = path.split("/session/")[1];
    return <InterviewRoom sessionId={id} apiBase={API_BASE} />;
  }

  return <Home apiBase={API_BASE} />;
}

function Home({ apiBase }) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const createSession = async () => {
    setCreating(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/api/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create");
      window.location.href = `/session/${data.id}`;
    } catch (e) {
      console.error(e);
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "#fff", background: "#222", minHeight: "100vh" }}>
      <h1>Online Coding Interview Platform</h1>
      <p>Create a session and share the link with the candidate.</p>
      <button onClick={createSession} disabled={creating}>
        {creating ? "Creating..." : "Create Session"}
      </button>
      {error && <p style={{ color: "red", marginTop: "1rem" }}>{error}</p>}
    </div>
  );
}
