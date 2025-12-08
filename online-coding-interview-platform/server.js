const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(cors());
app.use(express.json());

// In-memory room state: { [roomId]: { code, language, clients:Set<ws> } }
const rooms = {};

// --- REST API ---

// Create a new interview session
app.post("/api/sessions", (req, res) => {
    const id = crypto.randomUUID();
    rooms[id] = {
        code: "// Start coding here\n",
        language: "javascript",
        clients: new Set(),
    };
    res.json({ id });
});

// Get initial session data
app.get("/api/sessions/:id", (req, res) => {
    const room = rooms[req.params.id];
    if (!room) {
        return res.status(404).json({ error: "Session not found" });
    }
    res.json({
        id: req.params.id,
        code: room.code,
        language: room.language,
    });
});

// --- WebSocket for real-time collaboration ---

wss.on("connection", (ws, req) => {
    // Expected URL: ws://host/?roomId=...&username=...
    const params = new URLSearchParams(req.url.replace(/^.*\?/, ""));
    const roomId = params.get("roomId");
    const username = params.get("username") || "Anonymous";

    const room = rooms[roomId];
    if (!room) {
        ws.send(JSON.stringify({ type: "ERROR", message: "Room not found" }));
        ws.close();
        return;
    }

    room.clients.add(ws);

    // Send current state to the new client
    ws.send(
        JSON.stringify({
            type: "INIT",
            payload: {
                code: room.code,
                language: room.language,
                username,
            },
        })
    );

    broadcast(
        roomId,
        {
            type: "USER_JOINED",
            payload: { username },
        },
        ws
    );

    ws.on("message", (data) => {
        let msg;
        try {
            msg = JSON.parse(data.toString());
        } catch (e) {
            return;
        }

        switch (msg.type) {
            case "CODE_CHANGE": {
                const { code } = msg.payload;
                room.code = code;
                // Broadcast new code to everyone else
                broadcast(
                    roomId,
                    {
                        type: "CODE_UPDATE",
                        payload: { code },
                    },
                    ws
                );
                break;
            }
            case "LANGUAGE_CHANGE": {
                const { language } = msg.payload;
                room.language = language;
                broadcast(
                    roomId,
                    {
                        type: "LANGUAGE_UPDATE",
                        payload: { language },
                    },
                    ws
                );
                break;
            }
            default:
                break;
        }
    });

    ws.on("close", () => {
        room.clients.delete(ws);
        broadcast(roomId, {
            type: "USER_LEFT",
            payload: { username },
        });
    });
});

function broadcast(roomId, message, exceptWs = null) {
    const room = rooms[roomId];
    if (!room) return;
    const data = JSON.stringify(message);
    for (const client of room.clients) {
        if (client !== exceptWs && client.readyState === 1) {
            client.send(data);
        }
    }
}

// --- Serve frontend build (optional, only after `npm run build` in frontend) ---

const distPath = path.join(__dirname, "frontend", "dist");
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));

    // IMPORTANT: use REGEX route instead of "*" / "/*" string
    app.get(/.*/, (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
    });
}

const PORT = process.env.PORT || 4000;

// Only start the server if this file is run directly (node server.js)
// When we run tests, we'll import the server without starting it.
if (require.main === module) {
    server.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
    });
}

module.exports = { app, server, wss };

