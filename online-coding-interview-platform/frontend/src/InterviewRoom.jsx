import React, { useEffect, useRef, useState } from "react";
import { runInQuickJSSandbox } from "./quickjsRunner";
import CodeEditor from "./CodeEditor";

// In dev, always connect WS to backend on :4000
const WS_BASE = import.meta.env.DEV
    ? "ws://localhost:4000"
    : (location.protocol === "https:" ? "wss://" : "ws://") + window.location.host;

export default function InterviewRoom({ sessionId, apiBase }) {
    const [username, setUsername] = useState(() => {
        const u = localStorage.getItem("username");
        return u || `user-${Math.floor(Math.random() * 1000)}`;
    });
    const [connected, setConnected] = useState(false);
    const [code, setCode] = useState("// Loading...");
    const [language, setLanguage] = useState("javascript");
    const [logs, setLogs] = useState([]);
    const [result, setResult] = useState("");
    const [error, setError] = useState("");
    const [wsError, setWsError] = useState("");
    const wsRef = useRef(null);
    const sendTimeoutRef = useRef(null);

    // Optional: fetch initial data via HTTP (fallback if WS is slow)
    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch(`${apiBase}/api/sessions/${sessionId}`);
                if (!res.ok) return;
                const data = await res.json();
                setCode(data.code);
                setLanguage(data.language);
            } catch (_) {
                // ignore
            }
        };
        load();
    }, [apiBase, sessionId]);

    // Connect WebSocket
    useEffect(() => {
        const wsUrl = `${WS_BASE}/?roomId=${sessionId}&username=${encodeURIComponent(
            username
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            setConnected(true);
            setWsError("");
        };

        ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);
            switch (msg.type) {
                case "INIT":
                    setCode(msg.payload.code);
                    setLanguage(msg.payload.language);
                    break;
                case "CODE_UPDATE":
                    setCode(msg.payload.code);
                    break;
                case "LANGUAGE_UPDATE":
                    setLanguage(msg.payload.language);
                    break;
                default:
                    break;
            }
        };

        ws.onerror = () => {
            setWsError("WebSocket connection failed (check backend on :4000).");
        };

        ws.onclose = () => {
            setConnected(false);
        };

        return () => {
            ws.close();
        };
    }, [sessionId, username]);

    // Debounced code send
    const handleCodeChange = (newCode) => {
        setCode(newCode);
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        if (sendTimeoutRef.current) clearTimeout(sendTimeoutRef.current);
        sendTimeoutRef.current = setTimeout(() => {
            wsRef.current.send(
                JSON.stringify({ type: "CODE_CHANGE", payload: { code: newCode } })
            );
        }, 200);
    };

    const handleLanguageChange = (e) => {
        const lang = e.target.value;
        setLanguage(lang);
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        wsRef.current.send(
            JSON.stringify({ type: "LANGUAGE_CHANGE", payload: { language: lang } })
        );
    };

    const runCode = async () => {
        setLogs([]);
        setResult("");
        setError("");

        if (language !== "javascript") {
            setError("Execution currently supported only for JavaScript (via QuickJS WASM).");
            return;
        }

        try {
            const { logs: l, result: r, error: e } = await runInQuickJSSandbox(code);

            if (l && l.length) {
                setLogs(l);
            }

            if (e) {
                setError(String(e));
            } else if (r !== undefined) {
                if (typeof r === "string") {
                    setResult(r);
                } else {
                    setResult(JSON.stringify(r));
                }
            }
        } catch (err) {
            setError(String(err));
        }
    };

    // Listen to messages from iframe
    useEffect(() => {
        const handler = (event) => {
            const { type, payload } = event.data || {};
            switch (type) {
                case "RUN_LOGS":
                    setLogs(payload);
                    break;
                case "RUN_RESULT":
                    setResult(payload);
                    break;
                case "RUN_ERROR":
                    setError(payload);
                    break;
                default:
                    break;
            }
        };
        return () => window.removeEventListener("message", handler);
    }, []);

    const sessionLink = `${window.location.origin}/session/${sessionId}`;

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "sans-serif" }}>
            <header style={{ padding: "0.5rem 1rem", borderBottom: "1px solid #ddd", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                    <strong>Session:</strong> {sessionId}
                    <br />
                    <small>Share this link: {sessionLink}</small>
                </div>
                <div>
                    <label>
                        Username:{" "}
                        <input
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                localStorage.setItem("username", e.target.value);
                            }}
                            style={{ marginRight: "1rem" }}
                        />
                    </label>
                    <span
                        style={{
                            padding: "0.25rem 0.5rem",
                            borderRadius: "999px",
                            border: "1px solid",
                            borderColor: connected ? "green" : "red",
                        }}
                    >
                        {connected ? "Connected" : "Disconnected"}
                    </span>
                </div>
            </header>

            {wsError && (
                <div style={{ padding: "0.5rem 1rem", color: "red", borderBottom: "1px solid #ddd" }}>
                    {wsError}
                </div>
            )}

            <div style={{ flex: 1, display: "flex" }}>
                <div style={{ flex: 2, display: "flex", flexDirection: "column" }}>
                    <div style={{ padding: "0.5rem", borderBottom: "1px solid #ddd", display: "flex", gap: "1rem", alignItems: "center" }}>
                        <label>
                            Language:{" "}
                            <select value={language} onChange={handleLanguageChange}>
                                <option value="javascript">JavaScript</option>
                                <option value="python">Python (highlight only)</option>
                                <option value="java">Java (highlight only)</option>
                            </select>
                        </label>
                        <button onClick={runCode}>Run (QuickJS WASM sandbox)</button>
                    </div>
                    <div style={{ flex: 1 }}>
                        <CodeEditor value={code} language={language} onChange={handleCodeChange} />
                    </div>
                </div>

                <div style={{ flex: 1, borderLeft: "1px solid #ddd", display: "flex", flexDirection: "column" }}>
                    <div style={{ padding: "0.5rem", borderBottom: "1px solid #ddd" }}>
                        <strong>Output</strong>
                    </div>
                    <div style={{ padding: "0.5rem", flex: 1, overflow: "auto" }}>
                        {error && (
                            <div style={{ color: "red", marginBottom: "0.5rem" }}>
                                <strong>Error:</strong> {error}
                            </div>
                        )}
                        {logs.length > 0 && (
                            <div style={{ marginBottom: "0.5rem" }}>
                                <strong>Console:</strong>
                                <pre>{logs.join("\n")}</pre>
                            </div>
                        )}
                        {result && (
                            <div>
                                <strong>Result:</strong>
                                <pre>{result}</pre>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
