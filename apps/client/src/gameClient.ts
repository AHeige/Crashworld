import type {
  ClientIntent,
  ClientMessage,
  ServerEvent,
  ServerMessage,
  WorldSnapshot
} from "../../../packages/shared/src";

export class GameClient {
  socket: WebSocket;
  snapshot: WorldSnapshot | null = null;
  events: ServerEvent[] = [];

  constructor(name: string) {
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const host = location.hostname || "127.0.0.1";
    this.socket = new WebSocket(`${protocol}://${host}:2567`);
    this.socket.addEventListener("open", () => {
      console.info("[crashworld] socket open");
      const message: ClientMessage = {
        type: "join",
        name
      };
      this.socket.send(JSON.stringify(message));
    });

    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data) as ServerMessage;
      if (message.type === "snapshot") {
        this.snapshot = message.snapshot;
      }

      if (message.type === "event") {
        this.events.push(message.event);
        if (this.events.length > 30) {
          this.events.shift();
        }
      }
    });

    this.socket.addEventListener("close", () => {
      console.warn("[crashworld] socket closed");
    });

    this.socket.addEventListener("error", () => {
      console.error("[crashworld] socket error");
    });
  }

  sendIntent(intent: ClientIntent): void {
    if (this.socket.readyState !== WebSocket.OPEN) {
      return;
    }

    const message: ClientMessage = { type: "intent", intent };
    this.socket.send(JSON.stringify(message));
  }
}
