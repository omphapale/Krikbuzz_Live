const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const createPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;

    // Validate input
    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({
        message: "Invalid prediction data"
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    if (match.status !== "live") {
      return res.status(400).json({
        message: "Predictions are only available for live matches"
      });
    }

    if (innings !== match.innings) {
      return res.status(409).json({
        message: "This innings is no longer active"
      });
    }

    // Find the latest ball in the current innings
    const latestBall = await Ball.findOne({
      matchId,
      innings,
      inningsCycle: match.inningsCycle
    })
      .sort({ seq: -1 })
      .select("over")
      .lean();

    // Ball.over uses zero-based numbering
    const nextOver = latestBall ? latestBall.over + 1 : 0;

    // Only allow predictions for the next unstarted over
    if (over !== nextOver) {
      return res.status(409).json({
        message: "Predictions for this over are closed",
        nextAvailableOver: nextOver
      });
    }

    const prediction = await Prediction.create({
      matchId,
      userId: req.user._id,
      innings: match.innings,
      inningsCycle: match.inningsCycle,
      over,
      bucket
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    // MongoDB unique index prevents duplicate predictions
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted for this over"
      });
    }

    console.error("Prediction error:", error);

    return res.status(500).json({
      message: "Failed to submit prediction"
    });
  }
};

module.exports = { createPrediction };
