
const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      ref: "Match",
      required: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    innings: {
      type: Number,
      required: true
    },

    inningsCycle: {
      type: Number,
      required: true,
      default: 1
    },

    over: {
      type: Number,
      required: true
    },

    bucket: {
      type: String,
      enum: ["0-5", "6-10", "11+"],
      required: true
    },

    points: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["pending", "scored"],
      default: "pending"
    }
  },
  { timestamps: true }
);

// One prediction per user, match, innings and over
predictionSchema.index(
  { matchId: 1, userId: 1, inningsCycle: 1, innings: 1, over: 1 },
  { unique: true }
);

const Prediction = mongoose.model("Prediction", predictionSchema);

module.exports = Prediction
