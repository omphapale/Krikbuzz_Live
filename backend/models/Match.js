
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true
   },
      maxOvers: {
      type: Number,
      default: 20
   },  
    matchName: {
      type: String,
      required: true
    },
    team1: {
      type: String,
      required: true
    },
    team2: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming"
    },
    innings: {
      type: Number,
      default: 1
    },
      inningsCycle: {
      type: Number,
      default: 1
    },
    battingTeam: {
      type: String
    },
    totalRuns: {
      type: Number,
      default: 0
    },
    wickets: {
      type: Number,
      default: 0
    },
    legalBalls: {
      type: Number,
      default: 0
    },
    currentSeq: {
      type: Number,
      default: 0
    },
    inningsScores: {
  type: [
    {
      innings: Number,
      battingTeam: String,
      totalRuns: Number,
      wickets: Number,
      legalBalls: Number,
      overs: String,
      runRate: Number
    }
  ],
  default: []
}
  },
  { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match
