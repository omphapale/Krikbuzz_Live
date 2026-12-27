const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { createNextBall } = require("../services/matchSimulator");

const formatMatch = (match) => ({
  ...match.toObject(),
  overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
  runRate:
    match.legalBalls === 0
      ? 0
      : Number(
          (match.totalRuns / (match.legalBalls / 6)).toFixed(2)
        )
});

const getMatches = async (req, res) => {
  try {
    const matches = await Match.find();
    res.json(matches.map(formatMatch));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMatch = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({ message: "Match not found" });
    }

    res.json(formatMatch(match));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBalls = async (req, res) => {
  try {
    const since = Number(req.query.since || 0);

    if (!Number.isInteger(since) || since < 0) {
      return res.status(400).json({ message: "Invalid sequence number" });
    }

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gt: since }
    }).sort({ seq: 1 });

    res.json({ balls });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const simulateMatch = async (req, res) => {
  try {
    const ball = await createNextBall(req.params.id);
    res.status(201).json({ message: "Ball generated", ball });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getMatches,
  getMatch,
  getBalls,
  simulateMatch
};
