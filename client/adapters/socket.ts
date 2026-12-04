export interface SocketEvents {
  opened(): void;
  message(data: unknown): void;
  closed(code: number): void;
  failed(): void;
}

export interface SocketHandle {
  send(data: string): void;
  close(): void;
  dispose(): void;
}

export type SocketFactory = (url: string, events: SocketEvents) => SocketHandle;

export const nativeSocket: SocketFactory = (url, events) => {
  const socket = new WebSocket(url);
  const lifetime = new AbortController();
  socket.addEventListener('open', () => events.opened(), { signal: lifetime.signal });
  socket.addEventListener('message', event => events.message(event.data), { signal: lifetime.signal });
  socket.addEventListener('close', event => events.closed(event.code), { signal: lifetime.signal });
  socket.addEventListener('error', () => events.failed(), { signal: lifetime.signal });
  return {
    send: data => socket.send(data),
    close: () => socket.close(),
    dispose() { lifetime.abort(); socket.close(); },
  };
};
