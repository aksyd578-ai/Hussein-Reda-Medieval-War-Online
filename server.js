const http = require("http");
const WebSocket = require("ws");

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("Hussein Reda Medieval War Server Online");
});

const wss = new WebSocket.Server({ server });
const rooms = new Map();

wss.on("connection", (ws) => {
  ws.on("message", (data) => {
    let msg;

    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }

    if (msg.type === "create") {
      const code = String(msg.code || "123");

      if (rooms.has(code)) {
        ws.send(JSON.stringify({
          type: "error",
          message: "Room already exists"
        }));
        return;
      }

      rooms.set(code, new Set([ws]));
      ws.room = code;

      ws.send(JSON.stringify({
        type: "created",
        code
      }));
    }

    else if (msg.type === "join") {
      const code = String(msg.code || "");
      const room = rooms.get(code);

      if (!room || room.size >= 3) {
        ws.send(JSON.stringify({
          type: "error",
          message: "Room unavailable"
        }));
        return;
      }

      room.add(ws);
      ws.room = code;

      ws.send(JSON.stringify({
        type: "joined",
        code
      }));

      broadcast(room, {
        type: "playerJoined"
      }, ws);
    }

    else if (msg.type === "state" && ws.room) {
      const room = rooms.get(ws.room);
      if (room) broadcast(room, msg, ws);
    }
  });

  ws.on("close", () => {
    if (!ws.room) return;

    const room = rooms.get(ws.room);
    if (!room) return;

    room.delete(ws);

    broadcast(room, {
      type: "playerLeft"
    });

    if (room.size === 0) {
      rooms.delete(ws.room);
    }
  });
});

function broadcast(room, message, sender) {
  const data = JSON.stringify(message);

  for (const client of room) {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});