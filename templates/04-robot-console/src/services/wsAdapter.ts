import type { Transport, Command } from "./contracts";
export type Receive = Parameters<Transport["connect"]>[1];
export function socketTransport(
  open: (write: (value: unknown) => void) => void,
  decode: (msg: Record<string, unknown>, receive: Receive) => void,
  encode: (c: Command, write: (value: unknown) => void) => void,
): Transport {
  let socket: WebSocket | undefined;
  const write = (value: unknown) => {
    if (socket?.readyState !== WebSocket.OPEN) throw Error("Offline");
    socket.send(JSON.stringify(value));
  };
  return {
    connect(url, receive, closed) {
      if (!/^wss?:\/\//i.test(url)) throw Error();
      const ws = (socket = new WebSocket(url));
      ws.onopen = () => {
        open(write);
        receive({ log: "Socket open · awaiting robot state" });
      };
      ws.onmessage = (e) => {
        try {
          decode(JSON.parse(e.data), receive);
        } catch {
          closed("Invalid gateway frame. Check the protocol.");
        }
      };
      ws.onclose = () =>
        closed("Connection closed. Check the host and reconnect.");
    },
    send: (c) => encode(c, write),
    close() {
      if (socket) {
        socket.onclose = null;
        socket.onmessage = null;
        socket.close();
        socket = undefined;
      }
    },
  };
}
export function receiveState(msg: Record<string, unknown>, receive: Receive) {
  const state = msg as Parameters<Receive>[0];
  if (state.map) {
    if (
      state.map.width * state.map.height !== state.map.data.length ||
      !(state.map.resolution > 0)
    )
      throw Error();
    state.map = { ...state.map, data: Int8Array.from(state.map.data) };
  }
  if (
    state.arms &&
    !state.arms.every(
      (a) =>
        a.id &&
        a.tcp.length === 6 &&
        a.joints.length === a.torques.length &&
        [
          ...a.joints,
          ...a.tcp,
          ...a.torques,
          a.force,
          a.speed,
          a.opening,
          a.target,
        ].every(Number.isFinite) &&
        Array.isArray(a.poses),
    )
  )
    throw Error("Malformed arm snapshot");
  const patch: Parameters<Receive>[0] = {};
  for (const key of [
    "latched",
    "arms",
    "capabilities",
    "sequence",
    "subsystem",
    "mode",
    "action",
    "mission",
    "pose",
    "path",
    "goal",
    "telemetry",
    "video",
    "secondaryVideo",
    "fps",
    "scan",
    "map",
    "log",
  ] as const)
    if (key in state) Object.assign(patch, { [key]: state[key] });
  receive(patch);
}
export const wsAdapter = () =>
  socketTransport(
    (write) =>
      write({
        type: "subscribe",
        topics: ["state", "video", "logs", "capabilities", "arms", "sequence"],
      }),
    (msg, receive) => {
      if (msg.type === "state")
        receiveState(msg.data as Record<string, unknown>, receive);
    },
    (cmd, write) => write(cmd),
  );
