import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bot,
  MessageCircle,
  Trophy,
  Zap,
  Radio,
  Target,
} from "lucide-react";

const features = [
  {
    icon: Radio,
    title: "Live Ball-by-Ball",
    description: "Follow every delivery with real-time scores and instant updates.",
  },
  {
    icon: Target,
    title: "Match Predictions",
    description: "Predict runs in the next over and earn points for accuracy.",
  },
  {
    icon: Trophy,
    title: "Live Leaderboard",
    description: "Compete with other cricket fans and climb the rankings.",
  },
  {
    icon: Bot,
    title: "AI Match Assistant",
    description: "Ask questions and get answers grounded in match data.",
  },
  {
    icon: MessageCircle,
    title: "Fan Chat",
    description: "Share your reactions and discuss every moment with fans.",
  },
  {
    icon: Activity,
    title: "Live Match Insights",
    description: "Stay updated with scores, overs and run rates.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080d17] text-white">
      {/* Navbar */}
      <header className="relative z-20 border-b border-white/10 bg-[#080d17]/90">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link to="/" className="text-2xl font-black tracking-tight">
            KRIK<span className="text-green-500">BUZZ</span>
          </Link>

          <div className="hidden items-center gap-8 text-sm text-gray-400 md:flex">
            <a href="#home" className="hover:text-green-400">Home</a>
            <a href="#features" className="hover:text-green-400">Features</a>
            <a href="#about" className="hover:text-green-400">About</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="hidden rounded-lg px-4 py-2 text-sm text-gray-300 hover:text-white sm:block"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="rounded-lg bg-green-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-green-400"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section
        id="home"
        className="relative isolate flex min-h-[620px] items-center overflow-hidden"
      >
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_45%,rgba(22,163,74,0.20),transparent_45%)]" />
        <div className="absolute -right-32 top-20 -z-10 h-96 w-96 rounded-full bg-green-500/10 blur-[120px]" />

        <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 py-20 lg:grid-cols-2">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-green-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              THE GAME NEVER STOPS
            </div>

            <h1 className="max-w-2xl text-5xl font-black leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Every Ball.
              <br />
              Every Moment.
              <br />
              <span className="text-green-500">Every Fan.</span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-gray-400 sm:text-lg">
              Experience cricket beyond the scoreboard. Follow live action,
              predict the next over, compete with fans and ask AI about the match.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-green-500 px-6 py-4 font-bold text-black transition hover:bg-green-400"
              >
                Join Krikbuzz <ArrowRight size={18} />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-white/15 px-6 py-4 font-semibold text-white transition hover:border-green-500/50 hover:bg-white/5"
              >
                Login
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-8 text-sm">
              <div>
                <p className="text-2xl font-black text-white">LIVE</p>
                <p className="mt-1 text-gray-500">Ball updates</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">AI</p>
                <p className="mt-1 text-gray-500">Match assistant</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">FANS</p>
                <p className="mt-1 text-gray-500">One community</p>
              </div>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-full bg-green-500/20 blur-[90px]" />

            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#172b21] via-[#111c20] to-[#111827] p-6 shadow-2xl sm:p-9">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-[0.2em] text-gray-400">
                  KRIKBUZZ MATCH CENTRE
                </span>
                <span className="flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                  LIVE DEMO
                </span>
              </div>

              <div className="py-12 text-center">
                <div className="mb-8 flex items-center justify-center gap-8">
                  <div>
                    <div className="mb-3 text-5xl">🇮🇳</div>
                    <p className="font-bold">IND</p>
                  </div>
                  <span className="text-xl font-black text-gray-500">VS</span>
                  <div>
                    <div className="mb-3 text-5xl">🇦🇺</div>
                    <p className="font-bold">AUS</p>
                  </div>
                </div>

                <p className="text-sm text-green-400">LIVE CRICKET ACTION</p>
                <p className="mt-3 text-4xl font-black tracking-tight">
                  Follow Every Ball
                </p>
                <p className="mt-3 text-sm text-gray-400">
                  Real-time scoreboard and ball-by-ball updates
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-center">
                <div>
                  <Zap className="mx-auto mb-2 text-green-400" size={20} />
                  <p className="text-xs text-gray-400">Live Feed</p>
                </div>
                <div>
                  <Target className="mx-auto mb-2 text-green-400" size={20} />
                  <p className="text-xs text-gray-400">Predictions</p>
                </div>
                <div>
                  <Bot className="mx-auto mb-2 text-green-400" size={20} />
                  <p className="text-xs text-gray-400">AI Assistant</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-5 py-24">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="text-sm font-bold tracking-[0.2em] text-green-400">
            THE KRIKBUZZ EXPERIENCE
          </p>
          <h2 className="mt-4 text-3xl font-black sm:text-5xl">
            More Than Just Cricket Scores
          </h2>
          <p className="mt-5 leading-7 text-gray-400">
            Everything a cricket fan needs, brought together in one place.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-white/10 bg-[#111827] p-7 transition hover:-translate-y-1 hover:border-green-500/40"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 text-green-400 transition group-hover:bg-green-500 group-hover:text-black">
                  <Icon size={23} />
                </div>
                <h3 className="text-lg font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* About / CTA */}
      <section id="about" className="px-5 pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl border border-green-500/20 bg-gradient-to-r from-[#14251e] to-[#111827] px-7 py-16 text-center sm:px-16">
          <h2 className="text-3xl font-black sm:text-5xl">
            Don't Just Watch Cricket.
            <span className="block text-green-400">Be Part of It.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-gray-400">
            Join the Krikbuzz community and experience every delivery together.
          </p>
          <Link
            to="/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-green-500 px-7 py-4 font-bold text-black hover:bg-green-400"
          >
            Create Your Account <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p className="text-lg font-black">
            KRIK<span className="text-green-500">BUZZ</span>
          </p>
          <p className="text-sm text-gray-500">
            © 2026 Krikbuzz. Built for cricket fans.
          </p>
        </div>
      </footer>
    </main>
  );
}
