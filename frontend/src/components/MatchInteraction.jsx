
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Sparkles } from "lucide-react";
import { sendChatMessage, askMatchQuestion } from "../services/interactionService";
import { createMatchSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";

export default function MatchInteraction() {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [chatError, setChatError] = useState("");
  const [askError, setAskError] = useState("");
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const socket = createMatchSocket("demo", 0);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "chat") {
          setMessages((previous) => {
            if (previous.some((item) => item._id === data._id)) {
              return previous;
            }

            return [...previous, data];
          });
        }
      } catch (error) {
        console.error("Chat socket error:", error);
      }
    };

    return () => {
      socket.close();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (event) => {
    event.preventDefault();

    if (!chatText.trim() || sending) return;

    setSending(true);
    setChatError("");

    try {
      const result = await sendChatMessage(chatText.trim());

      setMessages((previous) => {
        if (previous.some((item) => item._id === result.chat._id)) {
          return previous;
        }

        return [...previous, result.chat];
      });

      setChatText("");
    } catch (error) {
      setChatError(
        error.response?.data?.message || "Unable to send message."
      );
    } finally {
      setSending(false);
    }
  };

  const handleAsk = async (event) => {
    event.preventDefault();

    if (!question.trim() || asking) return;

    setAsking(true);
    setAskError("");
    setAnswer("");

    try {
      const result = await askMatchQuestion(question.trim());
      setAnswer(result.answer);
      setQuestion("");
    } catch (error) {
      setAskError(
        error.response?.data?.message || "Unable to answer right now."
      );
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      {/* Fan Chat */}
      <div className="flex min-h-[420px] flex-col rounded-2xl border border-white/10 bg-[#111827] p-5">
        <div className="mb-4 flex items-center gap-2">
          <MessageCircle className="text-green-400" size={21} />
          <h2 className="text-lg font-bold">Fan Chat</h2>
          <span className="ml-auto text-xs text-green-400">Live</span>
        </div>

        <div
          className="flex-1 space-y-3 overflow-y-auto"
          aria-live="polite"
          aria-label="Fan chat messages"
        >
          {messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No messages yet. Start the conversation!
            </p>
          ) : (
            messages.map((item) => (
              <div key={item._id} className="rounded-xl bg-white/5 p-3">
                <p className="text-xs font-semibold text-green-400">
                  {item.userName}
                  {item.userId === user?._id && " (You)"}
                </p>
                <p className="mt-1 break-words text-sm text-gray-200">
                  {item.text}
                </p>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {chatError && (
          <p role="alert" className="my-2 text-xs text-red-400">
            {chatError}
          </p>
        )}

        <form onSubmit={handleSend} className="mt-4 flex gap-2">
          <input
            value={chatText}
            onChange={(event) => setChatText(event.target.value)}
            maxLength={500}
            placeholder="Say something..."
            aria-label="Chat message"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d17] px-4 py-3 text-sm outline-none focus:border-green-500"
          />
          <button
            type="submit"
            disabled={sending || !chatText.trim()}
            aria-label="Send message"
            className="rounded-xl bg-green-600 px-4 text-white hover:bg-green-500 disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </form>
        <p className="mt-2 text-xs text-gray-500">
          Messages are checked by AI moderation. Maximum 5 messages per 10 seconds.
        </p>
      </div>

      {/* Ask the Match */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="text-purple-400" size={21} />
          <h2 className="text-lg font-bold">Ask the Match</h2>
          <span className="ml-auto rounded-full bg-purple-500/10 px-2 py-1 text-xs text-purple-400">
            AI Assistant
          </span>
        </div>

        <p className="mb-5 text-sm text-gray-400">
          Ask questions about the current match. Answers use available match data.
        </p>

        <form onSubmit={handleAsk} className="space-y-3">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Example: What is the current score?"
            aria-label="Ask a question about the match"
            className="w-full resize-none rounded-xl border border-white/10 bg-[#080d17] p-4 text-sm outline-none focus:border-purple-500"
          />

          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="w-full rounded-xl bg-purple-600 px-4 py-3 font-semibold hover:bg-purple-500 disabled:opacity-40"
          >
            {asking ? "Thinking..." : "Ask Question"}
          </button>
        </form>

        {askError && (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {askError}
          </p>
        )}

        {answer && (
          <div className="mt-5 rounded-xl border border-purple-500/20 bg-purple-500/10 p-4">
            <p className="mb-2 text-xs font-semibold text-purple-400">
              AI RESPONSE
            </p>
            <p className="text-sm leading-6 text-gray-200">{answer}</p>
          </div>
        )}
      </div>
    </section>
  );
}
