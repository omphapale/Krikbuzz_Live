const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { broadcastBall } = require("./websocket");
const Prediction = require("../models/Prediction");
const { generateBallCommentary } = require("./commentaryService");

const getRandomOutcome = () => {
  const value = Math.random() * 100;

  if (value < 25) return { runs: 0, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 48) return { runs: 1, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 60) return { runs: 2, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 63) return { runs: 3, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 75) return { runs: 4, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 82) return { runs: 6, extras: 0, extraType: "none", wicket: false, isLegal: true };
  if (value < 87) return { runs: 0, extras: 0, extraType: "none", wicket: true, isLegal: true };
  if (value < 93) return { runs: 0, extras: 1, extraType: "wide", wicket: false, isLegal: false };
  if (value < 97) return { runs: 0, extras: 1, extraType: "no-ball", wicket: false, isLegal: false };

  return { runs: 0, extras: 1, extraType: "bye", wicket: false, isLegal: true };
};


const scoreCompletedOver = async (matchId, innings, inningsCycle, over) => {
  // Calculate total runs in the completed over
  const result = await Ball.aggregate([
    {
      $match: {
        matchId,
        innings,
        inningsCycle,
        over
      }
    },
    {
      $group: {
        _id: null,
        totalRuns: {
          $sum: { $add: ["$runs", "$extras"] }
        }
      }
    }
  ]);

  const actualRuns = result[0]?.totalRuns || 0;

  // Determine actual runs bucket
  const actualBucket =
    actualRuns <= 5 ? "0-5" :
    actualRuns <= 10 ? "6-10" : "11+";

  const buckets = ["0-5", "6-10", "11+"];

  const actualIndex = buckets.indexOf(actualBucket);

  // Find pending predictions for this over
  const predictions = await Prediction.find({
    matchId,
    innings,
    inningsCycle,
    over,
    status: "pending"
  });

  for (const prediction of predictions) {
    const predictedIndex = buckets.indexOf(prediction.bucket);

    let points = 0;

    if (predictedIndex === actualIndex) {
      points = 10;
    } else if (Math.abs(predictedIndex - actualIndex) === 1) {
      points = 3;
    }

    prediction.points = points;
    prediction.status = "scored";

    await prediction.save();
  }

  console.log(
    `Over ${over + 1} completed. Actual runs: ${actualRuns}, bucket: ${actualBucket}. Predictions scored: ${predictions.length}`
  );
};


const createDemoMatch = async () => {
  let match = await Match.findById("demo");

  if (!match) {
    match = await Match.create({
      _id: "demo",
      matchName: "Krikbuzz Live Demo",
      team1: "India",
      team2: "Australia",
      battingTeam: "India",
      status: "live",
      innings: 1,
      maxOvers: 20
    });
  }

  return match;
};

let ballGenerationQueue = Promise.resolve();

const createNextBallInternal = async (matchId = "demo") => {
  const match = await Match.findById(matchId);

  if (!match || match.status !== "live") {
    throw new Error("Live match not found");
  };
  

  const outcome = getRandomOutcome();

  const latestBall = await Ball.findOne({ matchId }).sort({ seq: -1 }).select("seq");
  const nextSeq = Math.max(match.currentSeq, latestBall?.seq || 0) + 1;
  const currentOver = Math.floor(match.legalBalls / 6);
  const currentBall = (match.legalBalls % 6) + 1;
  const scoringInnings = match.innings;
  const scoringInningsCycle = match.inningsCycle;

  const ball = await Ball.create({
    matchId,
    innings: match.innings,
    inningsCycle: match.inningsCycle,
    seq: nextSeq,
    over: currentOver,
    ball: currentBall,
    ...outcome
  });

  // Update scoreboard
  match.currentSeq = nextSeq;
  match.totalRuns += outcome.runs + outcome.extras;

  if (outcome.wicket) {
    match.wickets += 1;
  }

  if (outcome.isLegal) {
    match.legalBalls += 1;
  }

   const inningsFinished =
  match.wickets >= 10 ||
  match.legalBalls >= match.maxOvers * 6;

  const overCompleted =
  (outcome.isLegal && match.legalBalls % 6 === 0) || inningsFinished;

  // Start the next innings when an innings finishes.
 
if (inningsFinished) {
  match.inningsCycle += 1;
  // Save completed innings
  match.inningsScores.push({
    innings: match.innings,
    battingTeam: match.battingTeam,
    totalRuns: match.totalRuns,
    wickets: match.wickets,
    legalBalls: match.legalBalls,
    overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
    runRate:
      match.legalBalls === 0
        ? 0
        : Number(
            (match.totalRuns / (match.legalBalls / 6)).toFixed(2)
          )
  });

  if (match.innings >= 2) {
    match.innings = 1;
    match.battingTeam = match.team1;
    match.totalRuns = 0;
    match.wickets = 0;
    match.legalBalls = 0;
  } else {
    match.innings += 1;
    match.battingTeam =
      match.battingTeam === match.team1
        ? match.team2
        : match.team1;

    match.totalRuns = 0;
    match.wickets = 0;
    match.legalBalls = 0;
  }
}

  await match.save();

  // Broadcast the newly generated ball to connected clients
      broadcastBall(ball.toObject());

    // Generate commentary in the background.
// Do not wait for Gemini before continuing the simulator.
  generateBallCommentary(ball.toObject()).catch((error) => {
    console.error("Background commentary error:", error.message);
});  

    // Score predictions when six legal balls complete an over
  if (overCompleted) {
    scoreCompletedOver(
      matchId,
      scoringInnings,
      scoringInningsCycle,
      currentOver
    ).catch((error) => {
      console.error("Prediction scoring error:", error.message);
    });
  }  

  return ball;
};

// Public function: queue all ball-generation requests
const createNextBall = (matchId = "demo") => {
  const task = ballGenerationQueue.then(() =>
    createNextBallInternal(matchId)
  );

  ballGenerationQueue = task.catch(() => {});

  return task;
};


let simulatorTimer;
let isGenerating = false;

const startSimulator = async () => {
  await createDemoMatch();

  if (simulatorTimer) return;

  console.log("Krikbuzz demo simulator started");

  simulatorTimer = setInterval(async () => {
    if (isGenerating) return;

    isGenerating = true;

    try {
      const ball = await createNextBall("demo");
      console.log("New ball generated:", ball.seq);
    } catch (error) {
      console.error("Simulator error:", error.message);
    } finally {
      isGenerating = false;
    }
  }, 3000);
};

module.exports = {
  createDemoMatch,
  createNextBall,
  startSimulator
};
