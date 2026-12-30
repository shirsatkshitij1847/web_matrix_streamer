import WebSocket, { WebSocketServer } from "ws";
import fs from 'fs/promises';
import http from 'http';
import test from "playwright/test";

// --------------------------------------------------
// 1. HTTP SERVER
// --------------------------------------------------
let testExecutionId = `testexecution${Date.now()}`;
let testExecutionIdArr = [];

const httpServer = http.createServer(async (req, res) => {
    try {
        let filePath;

        if (req.url === '/') {
            filePath = './index.html';
        } 
        else if (req.url === '/apimetrix') {
            filePath = './index2.html';
        } 
        
        else {
            res.writeHead(404, {
                'Content-Type': 'text/plain'
            });
            return res.end('404 - Page Not Found');
        }

        const file = await fs.readFile(filePath);

        res.writeHead(200, {
            'Content-Type': 'text/html'
        });

        res.end(file);

    } catch (error) {
        res.writeHead(500);
        res.end('Unable to load HTML file');
    }
});

// --------------------------------------------------
// 2. WEBSOCKET SERVER
// --------------------------------------------------

const wss = new WebSocketServer({
    server: httpServer
});

// --------------------------------------------------
// 3. CONNECTION EVENT
// --------------------------------------------------

wss.on("connection", async (socket) => {

    console.log("Connected to screenshot streaming server!");

    socket.on("message", (message) => {

        try {

            const data = JSON.parse(message.toString());

            const { matrix, testExecutionId } = data;

            if (testExecutionIdArr.includes(testExecutionId)) {

                const obj = testExecutionIdArr[testExecutionId];
                obj.push(matrix);

            } else {
                testExecutionIdArr[testExecutionId] = [matrix];
            }

            console.log(testExecutionIdArr);
            

            console.log(`Matrix from ${testExecutionId}:`, matrix);

            // Broadcast matrix to all connected clients

            wss.clients.forEach(client => {

                if (client.readyState === WebSocket.OPEN) {

                    client.send(JSON.stringify(data));

                }

            });

            console.log("Total connected clients:", wss.clients.size);

        } catch (error) {

            console.error("Invalid matrix message:", error);

        }

    });

});

// --------------------------------------------------
// 4. START SERVER
// --------------------------------------------------

httpServer.listen(5000, "0.0.0.0", () => {

    console.log("Server is listening on port 5000");

});