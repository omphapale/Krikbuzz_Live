
const WebSocket = require("ws");
const Ball = require("../models/Ball");

const clientsByMatch = new Map();

// Send one ball and update the sequence after the send succeeds
const sendOneBall = (ws, ball) => {
  return new Promise((resolve, reject) => {
    if (ws.readyState !== WebSocket.OPEN) {
      return resolve(false);
    }

    ws.send(
      JSON.stringify({
        type: "ball",
        ...ball
      }),
      (error) => {
        if (error) {
          return reject(error);
        }

        ws.lastSentSeq = ball.seq;
        resolve(true);
      }
    );
  });
};

// Recover missing balls and deliver everything in sequence
const deliverBall = async (ws, ball) => {
  if (ws.readyState !== WebSocket.OPEN) return;

  // Ignore duplicates
  if (ball.seq <= ws.lastSentSeq) return;

  // Fetch missing balls if a sequence gap exists
  if (ball.seq > ws.lastSentSeq + 1) {
    console.warn(
      `Sequence gap for ${ws.matchId}: expected ${ws.lastSentSeq + 1}, received ${ball.seq}. Recovering...`
    );

    const missingBalls = await Ball.find({
      matchId: ws.matchId,
      seq: {
        $gt: ws.lastSentSeq,
        $lte: ball.seq
      }
    })
      .sort({ seq: 1 })
      .lean();

    for (const missingBall of missingBalls) {
      if (ws.readyState !== WebSocket.OPEN) return;

      if (missingBall.seq <= ws.lastSentSeq) continue;

      if (missingBall.seq !== ws.lastSentSeq + 1) {
        console.error(
          `Recovery failed for ${ws.matchId}. Expected ${ws.lastSentSeq + 1}, received ${missingBall.seq}`
        );

        ws.close(1011, "Unable to recover missing balls");
        return;
      }

      await sendOneBall(ws, missingBall);
    }

    // Confirm that the requested ball was delivered
    if (ws.lastSentSeq < ball.seq) {
      console.error(
        `Ball ${ball.seq} could not be recovered for ${ws.matchId}`
      );

      ws.close(1011, "Ball recovery incomplete");
    }

    return;
  }

  // Normal next ball
  if (ball.seq === ws.lastSentSeq + 1) {
    await sendOneBall(ws, ball);
  }
};

// Serialize delivery for each connected client
const queueBall = (ws, ball) => {
  ws.deliveryQueue = ws.deliveryQueue
    .then(() => deliverBall(ws, ball))
    .catch((error) => {
      console.error("Ball delivery error:", error.message);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Ball delivery failed");
      }
    });
};

// Broadcast each new ball to all clients watching that match
const broadcastBall = (ball) => {
  const clients = clientsByMatch.get(ball.matchId);

  if (!clients) return;

  for (const ws of clients) {
    if (ws.replaying) {
      ws.pendingBalls.push(ball);
    } else {
      queueBall(ws, ball);
    }
  }
};

// Broadcast approved chat messages to all clients watching the match
const broadcastChat = (chatMessage) => {
  const clients = clientsByMatch.get(chatMessage.matchId);

  if (!clients) return;

  const payload = JSON.stringify({
    type: "chat",
    ...chatMessage
  });

  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload, (error) => {
        if (error) {
          console.error("Chat broadcast error:", error.message);
        }
      });
    }
  }
};

// Broadcast AI commentary to all clients watching the match
const broadcastCommentary = (ball) => {
  const clients = clientsByMatch.get(ball.matchId);

  if (!clients) return;

  const payload = JSON.stringify({
    type: "commentary",
    matchId: ball.matchId,
    seq: ball.seq,
    innings: ball.innings,
    over: ball.over,
    ball: ball.ball,
    commentary: ball.commentary,
    commentaryStatus: ball.commentaryStatus
  });

  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload, (error) => {
        if (error) {
          console.error("Commentary broadcast error:", error.message);
        }
      });
    }
  }
};

const setupWebSocket = (server) => {
  const wss = new WebSocket.Server({
    server,
    path: "/ws"
  });

  wss.on("connection", async (ws, req) => {
    try {
      const url = new URL(req.url, "http://localhost");

      const matchId = url.searchParams.get("matchId") || "demo";
      const since = Number(url.searchParams.get("since") || 0);

      if (!Number.isSafeInteger(since) || since < 0) {
        ws.close(1008, "Invalid sequence number");
        return;
      }

      // Initialize client state
      ws.matchId = matchId;
      ws.lastSentSeq = since;
      ws.replaying = true;
      ws.pendingBalls = [];
      ws.deliveryQueue = Promise.resolve();

      if (!clientsByMatch.has(matchId)) {
        clientsByMatch.set(matchId, new Set());
      }

      // Register before fetching history
      clientsByMatch.get(matchId).add(ws);

      console.log(`Client connected: ${matchId}, since: ${since}`);

      // Find latest stored ball
      const latestBall = await Ball.findOne({ matchId })
        .sort({ seq: -1 })
        .select("seq")
        .lean();

      if (ws.readyState !== WebSocket.OPEN) return;

      const replayUntil = latestBall?.seq || 0;

      // Reject a sequence number ahead of the server
      if (since > replayUntil) {
        ws.close(1008, "Sequence number is ahead of the server");
        return;
      }

      // Fetch historical balls
      const missedBalls = await Ball.find({
        matchId,
        seq: {
          $gt: since,
          $lte: replayUntil
        }
      })
        .sort({ seq: 1 })
        .lean();

      if (ws.readyState !== WebSocket.OPEN) return;

      // Deliver historical balls in order
      for (const ball of missedBalls) {
        await deliverBall(ws, ball);

        if (ws.readyState !== WebSocket.OPEN) return;
      }

      // Process live balls buffered during replay
      while (ws.pendingBalls.length > 0) {
        ws.pendingBalls.sort((a, b) => a.seq - b.seq);

        const pending = ws.pendingBalls.splice(0);

        for (const ball of pending) {
          await deliverBall(ws, ball);

          if (ws.readyState !== WebSocket.OPEN) return;
        }
      }

      // Switch to live delivery
      ws.replaying = false;

      console.log(
        `Replay completed for ${matchId}. Last sequence: ${ws.lastSentSeq}`
      );

    } catch (error) {
      console.error("WebSocket error:", error.message);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Server error");
      }
    }
  });

  wss.on("connection", (ws) => {
    ws.on("close", () => {
      const clients = clientsByMatch.get(ws.matchId);

      if (clients) {
        clients.delete(ws);

        if (clients.size === 0) {
          clientsByMatch.delete(ws.matchId);
        }
      }

      console.log("WebSocket client disconnected");
    });
  });

  console.log("WebSocket server initialized at /ws");

  return wss;
};

module.exports = {
  setupWebSocket,
  broadcastBall,
  broadcastChat,
  broadcastCommentary
};
