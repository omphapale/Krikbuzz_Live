const { GoogleGenAI } = require("@google/genai");
const Ball = require("../models/Ball");
const { broadcastCommentary } = require("./websocket");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Generate factual commentary using only stored ball data.
const createFallbackCommentary = (ball) => {
  const totalRuns = ball.runs + ball.extras;

  if (ball.wicket) {
    return "Wicket! The batter is dismissed.";
  }

  if (ball.extraType === "wide") {
    return "Wide delivery. An extra run is added.";
  }

  if (ball.extraType === "no-ball") {
    return "No-ball! An extra run is added.";
  }

  if (ball.runs === 4 && ball.extras === 0) {
    return "Four runs from that delivery!";
  }

  if (ball.runs === 6 && ball.extras === 0) {
    return "Six runs! A maximum from that delivery!";
  }

  if (totalRuns === 0) {
    return "No run from that delivery.";
  }

  return `${totalRuns} run${totalRuns === 1 ? "" : "s"} from that delivery.`;
};

const publishCommentary = async (ballId) => {
  const updatedBall = await Ball.findById(ballId).lean();

  if (updatedBall) {
    broadcastCommentary(updatedBall);
  }
};

const generateBallCommentary = async (ball) => {
  // Every ball gets immediate factual commentary.
  const fallback = createFallbackCommentary(ball);

  await Ball.updateOne(
    { _id: ball._id },
    {
      $set: {
        commentary: fallback,
        commentaryStatus: "fallback"
      }
    }
  );

  await publishCommentary(ball._id);

  // Only request AI commentary for every fourth ball.
  // This keeps Gemini usage below the 15 requests/minute limit.
  if (ball.seq % 4 !== 0) {
    return fallback;
  }

  try {
    const prompt = `
You are a cricket commentator.

Write one short commentary sentence for this delivery.

Use ONLY the supplied data.
Never invent player names, shots, fielding details, or match statistics.

Rules:
- Total runs = runs + extras.
- Mention a wicket only if wicket is true.
- Do not invent match context.
- Keep the commentary under 25 words.

Delivery:
${JSON.stringify({
  innings: ball.innings,
  over: ball.over + 1,
  ball: ball.ball,
  runs: ball.runs,
  extras: ball.extras,
  extraType: ball.extraType,
  wicket: ball.wicket,
  isLegal: ball.isLegal
})}

Return only the commentary sentence.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    const commentary = response.text?.trim();

    if (!commentary) {
      throw new Error("Empty AI commentary");
    }

    await Ball.updateOne(
      { _id: ball._id },
      {
        $set: {
          commentary,
          commentaryStatus: "generated"
        }
      }
    );

    await publishCommentary(ball._id);

    console.log("AI commentary generated for ball:", ball.seq);

    return commentary;

  } catch (error) {
    // Keep the already-saved fallback commentary.
    console.error(
      `AI commentary unavailable for ball ${ball.seq}:`,
      error.message
    );

    return fallback;
  }
};

module.exports = { generateBallCommentary };