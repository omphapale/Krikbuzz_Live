const { GoogleGenAI } = require("@google/genai");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const askMatch = async (req, res) => {
  try {
    const { question } = req.body;
    const matchId = req.params.id;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a question."
      });
    }

    if (question.trim().length > 500) {
      return res.status(400).json({
        message: "Question cannot exceed 500 characters."
      });
    }

    const match = await Match.findById(matchId).lean();

    if (!match) {
      return res.status(404).json({
        message: "Match not found."
      });
    }

    // Player-level statistics are not stored in our current database.
         const unsupportedPattern =
      /\b(top scorer|highest scorer|strike rate|partnership|bowling figures|player stats|individual score|batter name|bowler name)\b/i;

      const predictionPattern =
      /\b(who will win|who is going to win|which team will win|predict the winner|match winner|winning team|who is likely to win|who will win this match)\b/i;
      
    if (unsupportedPattern.test(question)) {
      return res.status(200).json({
        answer: "I don't have enough stored match data to answer that yet. Player-level statistics are not available."
      });
    }

         if (predictionPattern.test(question)) {
      return res.status(200).json({
         answer: "I cannot reliably predict the match winner using the available stored data."
      });
      }

    const currentBalls = await Ball.find({
      matchId,
      innings: match.innings,
      inningsCycle: match.inningsCycle
    })
      .sort({ seq: -1 })
      .limit(10)
      .select("seq over ball runs extras extraType wicket isLegal commentary")
      .lean();

    const legalBalls = match.legalBalls || 0;
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate =
      legalBalls > 0
        ? Number((match.totalRuns / (legalBalls / 6)).toFixed(2))
        : 0;

    const matchFacts = {
      matchName: match.matchName,
      team1: match.team1,
      team2: match.team2,
      status: match.status,
      currentInnings: match.innings,
      battingTeam: match.battingTeam,
      score: `${match.totalRuns}/${match.wickets}`,
      overs,
      runRate,
      maximumOvers: match.maxOvers,
      completedInnings: match.inningsScores || [],
      recentDeliveries: currentBalls.reverse()
    };

      // Answer factual questions directly from MongoDB data.
    const normalizedQuestion = question.trim().toLowerCase();

    if (/\b(run rate|runrate|current rr)\b/.test(normalizedQuestion)) {
      return res.status(200).json({
        answer: String(runRate.toFixed(2))
      });
    }

    if (/\b(overs completed|how many overs|current overs|overs bowled)\b/.test(normalizedQuestion)) {
      return res.status(200).json({
        answer: overs
      });
    }

    if (/\b(current score|what is the score|score now|how many runs|current runs)\b/.test(normalizedQuestion)) {
      return res.status(200).json({
        answer: `${match.battingTeam}: ${match.totalRuns}/${match.wickets} (${overs} overs)`
      });
    }

    const prompt = `
You are Krikbuzz Live's cricket match assistant.

Answer the user's question using ONLY the supplied match data.

STRICT RULES:
1. Never invent runs, wickets, overs, players, teams, or statistics.
2. Do not assume information that is not explicitly provided.
3. Do not calculate player-level statistics.
4. If the requested information is unavailable, reply:
"I don't have enough stored match data to answer that yet."
5. Use the supplied score, overs and run rate exactly.
6. Keep the answer short and clear.

STORED MATCH DATA:
${JSON.stringify(matchFacts)}

USER QUESTION:
${question.trim()}

Return only the answer.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    const answer = response.text?.trim();

    if (!answer) {
      throw new Error("AI returned an empty answer.");
    }

    return res.status(200).json({ answer });

  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(503).json({
      message: "Ask the Match is temporarily unavailable. Please try again."
    });
  }
};

module.exports = { askMatch };
