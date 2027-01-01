import { API_BASE_URL, getAccessToken } from "./workspaceApi";

export type ConsultationWsHandler = (event: string, payload: Record<string, unknown>) => void;

export function consultationWsUrl(consultationId: string): string {
  const configuredApi = String(import.meta.env.VITE_WS_BASE_URL || API_BASE_URL || "").replace(/\/$/, "");
  const apiUrl = configuredApi ? new URL(configuredApi) : new URL(window.location.origin);
  const protocol = ["https:", "wss:"].includes(apiUrl.protocol) ? "wss:" : "ws:";
  return `${protocol}//${apiUrl.host}${apiUrl.pathname.replace(/\/$/, "")}/api/v1/consultation/${encodeURIComponent(consultationId)}/ws`;
}

export function connectConsultationRoom(
  consultationId: string,
  onEvent: ConsultationWsHandler,
): { send: (event: string, payload?: Record<string, unknown>) => boolean; close: () => void } {
  let socket: WebSocket;
  let closed = false;
  let retry: number | undefined;
  let delay = 500;

  const connect = () => {
    const current = new WebSocket(consultationWsUrl(consultationId));
    socket = current;
    current.addEventListener("open", () => {
      if (!closed) current.send(JSON.stringify({ token: getAccessToken() }));
    });
    current.addEventListener("close", ({ code }) => {
      if (closed || current !== socket) return;
      onEvent("connection.lost", {});
      if ([4401, 4403, 4404, 1008].includes(code)) return;
      retry = window.setTimeout(connect, delay);
      delay = Math.min(10000, delay * 2);
    });
    current.addEventListener("message", (message) => {
      if (closed || current !== socket) return;
      let data;
      try {
        data = JSON.parse(String(message.data));
      } catch {
        return;
      }
      if (data?.event === "session.snapshot") delay = 500;
      if (typeof data?.event !== "string") return;
      onEvent(data.event, data.payload || {});
      // Compare browsers on the same machine. This measures the next frame
      // opportunity after dispatch, not completion of GPU rendering.
      if (import.meta.env.DEV && Number.isSafeInteger(data.payload?.sent_ms) && !document.hidden) {
        const received = Date.now();
        const transport = received - data.payload.sent_ms;
        const event = data.event;
        requestAnimationFrame(() => {
          const elapsed = transport + Date.now() - received;
          if (elapsed >= 1000 || event !== "canvas.cursor") {
            console.debug("[canvas latency]", event, { transportMs: transport, nextFrameMs: elapsed });
          }
        });
      }
    });
  };
  connect();

  return {
    send(event, payload = {}) {
      if (!closed && socket.readyState === WebSocket.OPEN) {
        const sent_ms = import.meta.env.DEV && event.startsWith("canvas.") ? Date.now() : undefined;
        socket.send(JSON.stringify({ event, payload, sent_ms }));
        return true;
      }
      return false;
    },
    close() {
      closed = true;
      window.clearTimeout(retry);
      socket.close();
    },
  };
}

export const websocketService = {
  connectConsultationRoom,
  consultationWsUrl,
};
