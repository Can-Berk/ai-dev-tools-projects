import React from "react";

export default function CodeEditor({ value, language, onChange }) {
    return (
        <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                fontFamily: "monospace",
                fontSize: "14px",
                padding: "0.5rem",
                border: "1px solid #ccc",
                background: "#1e1e1e",
                color: "#f5f5f5",
                resize: "none",
            }}
            spellCheck={false}
        />
    );
}
