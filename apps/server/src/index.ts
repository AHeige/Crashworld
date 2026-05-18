import { createServer } from "node:http";
import { WebSocketServer, type RawData, type WebSocket } from "ws";
import type { ClientMessage, ServerMessage } from "../../../packages/shared/src";
import { MatchEngine } from "./match";

const PORT = Number(process.env.PORT ?? 2567);
const TICK_MS = 50;

const engine = new MatchEngine();
const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true, service: "citadel-server" }));
});

const wss = new WebSocketServer({ server: httpServer });
const connections = new Map<string, { socket: WebSocket; eventCursor: number }>();

const randomId = (): string => Math.random().toString(36).slice(2, 10);

wss.on("connection", (socket: WebSocket) => {
  const connectionId = randomId();
  connections.set(connectionId, { socket, eventCursor: 0 });

  socket.on("message", (payload: RawData) => {
    const message = JSON.parse(payload.toString()) as ClientMessage;
    if (message.type === "join") {
      engine.addConnection(connectionId, message.name);
      return;
    }

    if (message.type === "intent") {
      engine.handleIntent(connectionId, message.intent);
    }
  });

  socket.on("close", () => {
    engine.removeConnection(connectionId);
    connections.delete(connectionId);
  });
});

setInterval(() => {
  engine.update();

  for (const [connectionId, connection] of connections) {
    if (connection.socket.readyState !== 1) {
      continue;
    }

    const snapshotMessage: ServerMessage = {
      type: "snapshot",
      snapshot: engine.createSnapshotFor(connectionId)
    };
    connection.socket.send(JSON.stringify(snapshotMessage));

    const pendingEvents = engine.getEventsSince(connection.eventCursor);
    for (const event of pendingEvents) {
      const eventMessage: ServerMessage = { type: "event", event };
      connection.socket.send(JSON.stringify(eventMessage));
      connection.eventCursor += 1;
    }
  }
}, TICK_MS);

httpServer.listen(PORT, () => {
  console.log(`[citadel-server] listening on http://127.0.0.1:${PORT}`);
});
