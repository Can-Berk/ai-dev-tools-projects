# 🧠 Online Coding Interview Platform

A full-stack platform for conducting live, collaborative coding interviews.

## ✨ Features

- 🔗 Create shareable coding interview sessions
- 🧑‍💻 Multiple participants editing the same code in real time
- 🔄 WebSocket-based live collaboration
- 🎨 Syntax highlighting for JavaScript, Python, and Java (CodeMirror 6)
- 🔒 Safe, **client-side-only** code execution using **QuickJS compiled to WebAssembly**
- 🧪 Automated integration tests for REST + WebSocket interactions
- 🛠 Dev workflow using `concurrently` (run backend + frontend with one command)
- 🐳 Docker support for creating a production-ready container

---

## 🧱 Architecture

At a high level, the system looks like this:

```mermaid
flowchart LR
    subgraph Browser
        UI["React + CodeMirror<br/>Frontend"]
        VM["QuickJS - WASM<br/>Code Sandbox"]
    end

    subgraph Server
        API["Express<br/>REST API"]
        WSS["WebSocket<br/>Server"]
    end

    UI <-->|code / logs / result| VM
    UI <--> API
    UI <--> WSS
```

## 📁 Project Structure

```txt
online-coding-interview-platform/
  Dockerfile                 # Multi-stage production build
  render.yaml                # Render Blueprint configuration
  server.js                  # Express + WebSocket backend
  package.json               # Backend + test scripts
  jest.config.cjs            # Jest configuration
  tests/
    integration.test.js      # HTTP + WebSocket integration tests
  frontend/
    package.json             # Vite + React project
    public/
      index.html
    src/
      App.jsx
      CodeEditor.jsx         # CodeMirror-based editor
      InterviewRoom.jsx      # Real-time editor + execution panel
      quickjsRunner.js       # QuickJS-WASM execution sandbox
      main.jsx
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation

1. Navigate to the project directory:
   ```bash
   cd online-coding-interview-platform
   ```

2. Install backend dependencies:
   ```bash
   npm install
   ```

3. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   cd ..
   ```

### 🧑‍💻 Development Mode

You can run both servers (backend + frontend) with one command:

```bash
npm run dev
```

This starts:
- **Backend:** http://localhost:4000
- **Frontend (Vite):** http://localhost:5173

Open **http://localhost:5173** to start the app.

### 🧪 Running Tests

Integration tests verify session creation and WebSocket message propagation.

```bash
npm test
```

### 🐳 Docker Build

To build and run the application using Docker:

1. **Build the image:**
   ```bash
   docker build -t interview-platform .
   ```

2. **Run the container:**
   ```bash
   docker run -p 4000:4000 interview-platform
   ```

The application will be available at **http://localhost:4000**.

---

## ☁️ Deployment on Render

This project is configured for easy deployment on [Render](https://render.com/).

### Steps to Deploy

1.  **Move `render.yaml` to the Root**: Ensure the `render.yaml` file is in the root of your git repository.
2.  **Connect to Render**:
    *   Go to the [Render Dashboard](https://dashboard.render.com/).
    *   Click **New +** -> **Blueprint**.
    *   Connect your repository.
3.  **Approve**: Render will detect the configuration and deploy your app automatically.

The `render.yaml` handles:
*   Setting the `rootDir` correctly.
*   Building the Docker container using `npm ci --omit=dev`.
*   Exposing the correct port (4000).

---

## 🧱 Backend Overview (Express + WebSockets)

### REST API

| Method | Path | Description |
|---|---|---|
| POST | `/api/sessions` | Create a new interview session |
| GET | `/api/sessions/:id` | Get initialized session data |

### WebSocket API

**URL:** `ws://localhost:4000/?roomId=SESSION_ID&username=NAME`

**Messages:**

| Type | Direction | Description |
|---|---|---|
| `INIT` | Server → Client | Initial code + language |
| `CODE_CHANGE` | Client → Server | User modified code |
| `CODE_UPDATE` | Server → Clients | Broadcast updated code |
| `LANGUAGE_CHANGE` | Client → Server | User changed language |
| `LANGUAGE_UPDATE` | Server → Clients | Broadcast updated language |

Session state is maintained in-memory.

## 🧩 Frontend Overview (React + CodeMirror + WebSockets)

The frontend uses:
- **React** for UI layer
- **CodeMirror 6** for syntax highlighting
- **WebSockets** for real-time collaboration
- **QuickJS (WASM)** for secure client-side code execution

### 🔒 Secure Code Execution with QuickJS WebAssembly

The platform executes candidate code only in the browser, never on the server.

**Execution Flow:**
1. User clicks **Run**.
2. React calls `runInQuickJSSandbox(code)`.
3. A QuickJS WebAssembly VM is loaded.
4. A fresh VM context is created per execution.
5. Custom `console.log` implementation captures logs.
6. Candidate code runs inside QuickJS WASM.
7. Result / logs / error are returned to React.
8. VM is destroyed.

**Security:**
- 🛡️ No DOM access
- 🛡️ No network access
- 🛡️ No access to the page’s real JS environment
- 🛡️ Server never receives or executes code

---

## 📸 Demo

![Coding Interview Platform Demo](example_coding_interview_app.png)