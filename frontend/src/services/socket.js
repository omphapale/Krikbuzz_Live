
export const createMatchSocket = (matchId = "demo", since = 0) => {
  const socket = new WebSocket(
    `wss://krikbuzz-backend-5h22.onrender.com/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`
  );

  return socket;
};
