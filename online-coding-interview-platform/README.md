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

---

## 🧱 Architecture

At a high level, the system looks like this:

```mermaid
flowchart LR
  subgraph Browser
    UI[React + CodeMirror\n(Frontend)]
    VM[QuickJS (WASM)\nCode Sandbox]
  end

  subgraph Server
    API[Express REST API]
    WSS[WebSocket Server]
  end

  UI <-- code / logs / result --> VM
  UI <--> API
  UI <--> WSS

# 📁 Project Structure

```txt
interview_platform/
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


🚀 Getting Started
Install dependencies

From the project root:

npm install


Then install frontend dependencies:

cd frontend
npm install

🧑‍💻 Development Mode (Frontend + Backend Together)

You can run both servers (backend + frontend) with one command, thanks to concurrently.

From the project root:

npm run dev


This starts:

Backend on http://localhost:4000

Frontend (Vite) on http://localhost:5173

Open:

http://localhost:5173

🧪 Running Tests

Integration tests verify:

Session creation via REST API

WebSocket message propagation (client A → server → client B)

To run tests:

npm test


Expected output:

PASS tests/integration.test.js
  Interview platform integration
    ✓ creates a session and returns initial data
    ✓ broadcasts code changes between clients

🧱 Backend Overview (Express + WebSockets)

The backend provides:

REST API
Method	Path	Description
POST	/api/sessions	Create a new interview session
GET	/api/sessions/:id	Get initialized session data
WebSocket API

Clients connect using:

ws://localhost:4000/?roomId=SESSION_ID&username=NAME


Supported WS messages:

Type	Direction	Description
INIT	Server → client	Initial code + language
CODE_CHANGE	Client → server	User modified code
CODE_UPDATE	Server → clients	Broadcast updated code
LANGUAGE_CHANGE	Client → server	User changed language
LANGUAGE_UPDATE	Server → clients	Broadcast updated language

Session state is maintained in-memory.

🧩 Frontend Overview (React + CodeMirror + WebSockets)

The frontend uses:

React for UI layer

CodeMirror 6 for syntax highlighting

WebSockets for real-time collaboration

QuickJS (WASM) for secure client-side code execution

🔒 Secure Code Execution with QuickJS WebAssembly

The platform executes candidate code only in the browser, never on the server.

We use:

quickjs-emscripten


…a WebAssembly build of the QuickJS JavaScript engine.

Execution flow:

User clicks Run

React calls:

runInQuickJSSandbox(code)


A QuickJS WebAssembly VM is loaded

A fresh VM context is created per execution

Custom console.log implementation captures logs

Candidate code runs inside QuickJS WASM

Result / logs / error are returned to React

Why this is secure?

No DOM access

No network access

No access to the page’s real JS environment

VM is destroyed after every run

Server never receives or executes code

🖥 Production Build

To build and serve the final app from the backend:

cd frontend
npm run build
cd ..
npm start


The entire application is then available at:

http://localhost:4000