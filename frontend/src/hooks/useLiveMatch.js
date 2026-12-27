import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import { createMatchSocket } from "../services/socket";

const MATCH_ID = "demo";
const MAX_FEED_ITEMS = 20;

export default function useLiveMatch() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("connecting");

  const lastSeqRef = useRef(0);
  const socketRef = useRef(null);

  const refreshMatch = useCallback(async () => {
    const response = await api.get(`/matches/${MATCH_ID}`);
    setMatch(response.data);
  }, []);

  useEffect(() => {
    let mounted = true;
    let reconnectTimer;
    let activeSocket;

    const loadMatch = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/matches/${MATCH_ID}`);
        if (!mounted) return;

        const currentMatch = response.data;
        setMatch(currentMatch);

        const currentSeq = currentMatch.currentSeq || 0;
        lastSeqRef.current = currentSeq;

        const ballResponse = await api.get(
          `/matches/${MATCH_ID}/balls`,
          {
            params: {
              since: Math.max(0, currentSeq - MAX_FEED_ITEMS),
            },
          }
        );

        if (!mounted) return;

        const initialBalls = (ballResponse.data.balls || [])
          .sort((a, b) => b.seq - a.seq)
          .slice(0, MAX_FEED_ITEMS);

        setBalls(initialBalls);

        setLoading(false);
        connectSocket();
      } catch (err) {
        if (!mounted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load match information."
        );
        setLoading(false);
      }
    };

    const connectSocket = (since = lastSeqRef.current) => {
      if (!mounted) return;

      setConnectionStatus("connecting");

      const socket = createMatchSocket(MATCH_ID, since);
      activeSocket = socket;
      socketRef.current = socket;

      socket.onopen = () => {
        if (mounted) {
          setConnectionStatus("connected");
        }
      };

      socket.onmessage = async (event) => {
        if (!mounted) return;

        try {
          const data = JSON.parse(event.data);

          if (data.type === "ball") {
            const seq = Number(data.seq);

            if (!Number.isInteger(seq) || seq <= lastSeqRef.current) {
              return;
            }

            lastSeqRef.current = seq;

            setBalls((previous) => {
              const updated = [
                { ...data },
                ...previous.filter((ball) => ball.seq !== seq),
              ];

              return updated.slice(0, MAX_FEED_ITEMS);
            });

            // MongoDB remains the source of truth for the score.
            try {
              await refreshMatch();
            } catch (err) {
              console.error("Score refresh failed:", err);
            }
          }

          if (data.type === "commentary") {
            setBalls((previous) =>
              previous.map((ball) =>
                ball.seq === data.seq
                  ? {
                      ...ball,
                      commentary: data.commentary,
                      commentaryStatus: data.commentaryStatus,
                    }
                  : ball
              )
            );
          }
        } catch (err) {
          console.error("WebSocket message error:", err);
        }
      };

      socket.onclose = () => {
        if (!mounted) return;

        setConnectionStatus("disconnected");

        reconnectTimer = setTimeout(() => {
          connectSocket(lastSeqRef.current);
        }, 2000);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    loadMatch();

    return () => {
      mounted = false;
      clearTimeout(reconnectTimer);

      if (activeSocket) {
        activeSocket.onclose = null;
        activeSocket.close();
      }

      socketRef.current = null;
    };
  }, [refreshMatch]);

  return {
    match,
    balls,
    loading,
    error,
    connectionStatus,
    refreshMatch,
  };
}
