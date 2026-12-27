import {
  Activity,
  CircleDot,
  RefreshCw,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut } from "lucide-react";
import useLiveMatch from "../hooks/useLiveMatch";
import PredictionPanel from "../components/PredictionPanel";
import MatchInteraction from "../components/MatchInteraction";

function LiveMatch() {

   const { user, logout } = useAuth();
   const navigate = useNavigate();
   const handleLogout = () => {
      logout();
   navigate("/login", { replace: true });
   };

  const {
    match,
    balls,
    loading,
    error,
    connectionStatus,
    refreshMatch,
  } = useLiveMatch();

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#080d17] text-white">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 animate-spin text-green-500" size={32} />
          <p className="text-gray-400">Loading live match...</p>
        </div>
      </main>
    );
  }

  if (error || !match) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#080d17] p-6 text-white">
        <div className="text-center">
          <p className="mb-4 text-red-400">{error || "Match unavailable"}</p>
          <button
            onClick={refreshMatch}
            className="rounded-lg bg-green-600 px-5 py-3 font-semibold hover:bg-green-500"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  const overs =
    match.overs ??
    `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

  const runRate = Number(match.runRate || 0).toFixed(2);

  const formatDelivery = (ball) => {
    if (ball.wicket) return "W";
    if (ball.extraType === "wide") return "WD";
    if (ball.extraType === "no-ball") return "NB";
    if (ball.extraType === "bye") return `${ball.extras}B`;
    if (ball.extraType === "leg-bye") return `${ball.extras}LB`;
    return String(ball.runs + (ball.extras || 0));
  };

  return (
    <main className="min-h-screen bg-[#080d17] text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080d17]/95 backdrop-blur">
        
<div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
  <a href="/" className="text-xl font-black tracking-tight">
    KRIK<span className="text-green-500">BUZZ</span>
  </a>

  <div className="flex items-center gap-4">
    <div className="flex items-center gap-2 text-xs sm:text-sm">
      {connectionStatus === "connected" ? (
        <Wifi size={16} className="text-green-400" />
      ) : (
        <WifiOff size={16} className="text-yellow-400" />
      )}

      <span className="text-gray-400">
        {connectionStatus === "connected"
          ? "Live connection"
          : connectionStatus === "connecting"
            ? "Connecting..."
            : "Reconnecting..."}
      </span>
            </div>
            <span className="hidden text-sm text-gray-300 sm:block">
               {user?.name}
            </span>
            <button
               onClick={handleLogout}
               className="flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
               <LogOut size={16} />
               Logout
            </button>
         </div>
         </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-10">

        {/* Match heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-sm text-gray-500">MATCH CENTRE</p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {match.matchName}
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              {match.team1} vs {match.team2}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            {match.status === "live" ? "LIVE" : match.status.toUpperCase()}
          </div>
        </section>

        {/* Scoreboard */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#14251e] to-[#111827] p-5 sm:p-8">
          <div className="mb-6 flex items-center gap-2 text-sm text-green-400">
            <Activity size={17} />
            INNINGS {match.innings}
          </div>

          <p className="mb-2 text-sm font-medium text-gray-400">
            {match.battingTeam || "Batting team"}
          </p>

          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-5xl font-black tracking-tight sm:text-7xl">
              {match.totalRuns}
              <span className="text-gray-500">/{match.wickets}</span>
            </h2>
            <span className="text-lg text-gray-400">
              ({overs} overs)
            </span>
          </div>

          <div className="my-7 h-px bg-white/10" />

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-500">RUN RATE</p>
              <p className="mt-1 text-2xl font-bold">{runRate}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">MAX OVERS</p>
              <p className="mt-1 text-2xl font-bold">{match.maxOvers}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">LEGAL BALLS</p>
              <p className="mt-1 text-2xl font-bold">{match.legalBalls}</p>
            </div>
          </div>
        </section>

        {/* Recent balls */}
        <section className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CircleDot className="text-green-400" size={19} />
                <h2 className="text-lg font-bold">Ball-by-ball</h2>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Latest deliveries · Newest first
              </p>
            </div>

            <span className="text-xs text-gray-500">
              Seq. {match.currentSeq}
            </span>
          </div>

          {balls.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No deliveries available yet.
            </p>
          ) : (
            <div className="space-y-3">
              {balls.map((ball) => (
                <div
                  key={`${ball.seq}`}
                  className="flex items-start gap-3 border-b border-white/5 pb-3 last:border-0"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      ball.wicket
                        ? "bg-red-500/15 text-red-400"
                        : ball.runs === 4 || ball.runs === 6
                          ? "bg-green-500/15 text-green-400"
                          : "bg-white/5 text-white"
                    }`}
                  >
                    {formatDelivery(ball)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                        Innings {ball.innings} · Over {ball.over + 1}.{ball.ball}

                        <span className="ml-2 text-xs font-normal text-gray-500">
                           {ball.isLegal ? "Legal delivery" : "Extra delivery"}
                        </span>
                     </p>

                    <p className="mt-1 text-sm text-gray-400">
                      {ball.commentary || "Commentary pending..."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Predictions & Leaderboard */}
            <PredictionPanel match={match} />

         {/* Fan Chat & Ask the Match */}
            <MatchInteraction />
            
      </div>
    </main>
  );
}

export default LiveMatch;
