import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import {
  submitPrediction,
  getLeaderboard,
} from "../services/predictionService";
import { useAuth } from "../context/AuthContext";

const BUCKETS = ["0-5", "6-10", "11+"];

export default function PredictionPanel({ match }) {
  const { user } = useAuth();

  const [bucket, setBucket] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [predictionOver, setPredictionOver] = useState(null);
  const [predictionInnings, setPredictionInnings] = useState(null);

  const loadLeaderboard = async () => {
    try {
      const data = await getLeaderboard();
      setLeaderboard(data.leaderboard || []);
    } catch (error) {
      console.error("Leaderboard error:", error);
    } finally {
      setLoadingBoard(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
    const interval = setInterval(loadLeaderboard, 15000);

    return () => clearInterval(interval);
  }, []);

  // Find the next unstarted over from the latest delivery.
  useEffect(() => {
    let active = true;

    const loadNextOver = async () => {
      try {
        const response = await fetch(
          `/api/matches/${encodeURIComponent(match._id)}/balls?since=0`
        );

        if (!response.ok) throw new Error("Could not load deliveries");

        const data = await response.json();
        const currentBalls = (data.balls || []).filter(
          (ball) =>
            ball.innings === match.innings &&
            ball.inningsCycle === match.inningsCycle
        );

        const latestBall = currentBalls.reduce(
          (latest, ball) =>
            !latest || ball.seq > latest.seq ? ball : latest,
          null
        );

        const nextOver = latestBall ? latestBall.over + 1 : 0;

        if (active) {
          setPredictionOver(nextOver);
          setPredictionInnings(match.innings);
        }
      } catch (error) {
        console.error("Next over error:", error);
      }
    };

    loadNextOver();
    const interval = setInterval(loadNextOver, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [match._id, match.innings, match.inningsCycle]);

  const handleSubmit = async () => {
    if (!bucket || predictionOver === null) return;

    setSubmitting(true);
    setMessage("");

    try {
      const result = await submitPrediction({
        innings: predictionInnings,
        over: predictionOver,
        bucket,
      });

      setMessage(result.message || "Prediction submitted!");
      setBucket("");
      await loadLeaderboard();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not submit prediction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      {/* Prediction */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
        <Trophy className="mb-3 text-yellow-400" size={23} />

        <h2 className="text-lg font-bold">Predict the next over</h2>

        <p className="mt-2 text-sm text-gray-400">
          How many runs will be scored in over {(predictionOver ?? 0) + 1}?
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {BUCKETS.map((item) => (
            <button
              key={item}
              onClick={() => setBucket(item)}
              className={`rounded-xl border px-2 py-4 text-sm font-bold transition ${
                bucket === item
                  ? "border-green-500 bg-green-500/15 text-green-400"
                  : "border-white/10 bg-white/5 text-gray-300 hover:border-green-500/50"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={
            !bucket ||
            submitting ||
            predictionOver === null ||
            match.status !== "live"
          }
          className="mt-5 w-full rounded-xl bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? "Submitting..." : "Submit prediction"}
        </button>

        {message && (
          <p role="status" className="mt-3 text-sm text-green-400">
            {message}
          </p>
        )}

        <p className="mt-4 text-xs text-gray-500">
          Exact prediction: 10 points · Adjacent prediction: 3 points.
        </p>
      </div>

      {/* Leaderboard */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
        <h2 className="mb-5 text-lg font-bold">Fan leaderboard</h2>

        {loadingBoard ? (
          <p className="text-sm text-gray-400">Loading leaderboard...</p>
        ) : leaderboard.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No predictions scored yet.
          </p>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((fan) => (
              <div
                key={fan.userId}
                className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                  fan.userId === user?._id
                    ? "border border-green-500/30 bg-green-500/10"
                    : "bg-white/5"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 text-sm font-bold text-yellow-400">
                    #{fan.rank}
                  </span>
                  <span className="text-sm font-medium">{fan.name}</span>
                </div>

                <span className="text-sm font-bold text-green-400">
                  {fan.points} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
