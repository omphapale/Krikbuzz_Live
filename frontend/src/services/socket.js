
export const createMatchSocket = (matchId = "demo", since = 0) => {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

  const socket = new WebSocket(
    `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`
  );

  return socket;
};

