require("dotenv").config();

const http = require("http");
const app = require("./app");
const connectToDB = require("./config/database");
const { startSimulator } = require("./services/matchSimulator");
const { setupWebSocket } = require("./services/websocket");

const server = http.createServer(app);

// Attach WebSocket
setupWebSocket(server);

// Start database and simulator
connectToDB();
startSimulator();

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
