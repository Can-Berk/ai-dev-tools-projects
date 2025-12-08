const request = require("supertest");
const WebSocket = require("ws");
const { app, server } = require("../server");

let port;

// Start server on a random free port before tests
beforeAll((done) => {
    const listener = server.listen(0, () => {
        port = listener.address().port;
        console.log("Test server listening on", port);
        done();
    });
});

// Close server after tests
afterAll((done) => {
    server.close(done);
});

describe("Interview platform integration", () => {
    test("POST /api/sessions creates a session and GET returns initial data", async () => {
        const api = request(app);

        // Create a new session
        const createRes = await api.post("/api/sessions").send({});
        expect(createRes.status).toBe(200);
        expect(createRes.body.id).toBeDefined();

        const sessionId = createRes.body.id;

        // Fetch the session
        const getRes = await api.get(`/api/sessions/${sessionId}`);
        expect(getRes.status).toBe(200);
        expect(getRes.body.id).toBe(sessionId);
        expect(getRes.body.code).toContain("// Start coding here");
        expect(getRes.body.language).toBe("javascript");
    });

    test("WebSocket: code changes from one client are broadcast to another", (done) => {
        const api = request(app);

        // 1. Create a session via HTTP first
        api
            .post("/api/sessions")
            .send({})
            .then((createRes) => {
                expect(createRes.status).toBe(200);
                const sessionId = createRes.body.id;

                const wsUrl = `ws://localhost:${port}/?roomId=${sessionId}`;

                // 2. Connect client A and B
                const clientA = new WebSocket(wsUrl + "&username=alice");
                const clientB = new WebSocket(wsUrl + "&username=bob");

                let clientBInitReceived = false;

                clientB.on("message", (data) => {
                    const msg = JSON.parse(data.toString());

                    if (msg.type === "INIT") {
                        clientBInitReceived = true;
                    }

                    if (msg.type === "CODE_UPDATE") {
                        try {
                            expect(clientBInitReceived).toBe(true);
                            expect(msg.payload.code).toBe("console.log('hello');");
                            clientA.close();
                            clientB.close();
                            done();
                        } catch (err) {
                            done(err);
                        }
                    }
                });

                clientB.on("error", (err) => done(err));

                clientA.on("open", () => {
                    // After A is connected and INIT is sent, send a CODE_CHANGE
                    const msg = {
                        type: "CODE_CHANGE",
                        payload: {
                            code: "console.log('hello');",
                        },
                    };
                    clientA.send(JSON.stringify(msg));
                });

                clientA.on("error", (err) => done(err));
            })
            .catch(done);
    });
});
