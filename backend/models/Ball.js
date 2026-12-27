
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      ref: "Match",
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
    seq: {
      type: Number,
      required: true
    },
    over: {
      type: Number,
      required: true
    },
    ball: {
      type: Number,
      required: true
    },
    runs: {
      type: Number,
      default: 0
    },
    extras: {
      type: Number,
      default: 0
    },
    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none"
    },
    wicket: {
      type: Boolean,
      default: false
    },
    isLegal: {
      type: Boolean,
      default: true
    },
    commentary: {
      type: String,
      default: ""
    },
    commentaryStatus: {
      type: String,
      enum: ["pending", "generated", "fallback", "failed"],
      default: "pending"
    }
  },
  { timestamps: true }
);

// Each match must have unique sequence numbers.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball
