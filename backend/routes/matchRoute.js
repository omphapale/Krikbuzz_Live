const express = require("express");
const router = express.Router();

const { getMatches, getMatch, getBalls, simulateMatch } = require("../controllers/matchController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { createPrediction } = require("../controllers/predictionController");
const { getLeaderboard } = require("../controllers/leaderboardController");
const { sendChatMessage } = require("../controllers/chatController");
const chatRateLimiter = require("../middleware/chatRateLimiter").default;
const { askMatch } = require("../controllers/askController");

//routes
router.get("/", getMatches);
router.get("/:id/balls", getBalls);
router.get("/:id", getMatch);

router.post("/:id/simulate", protect, authorizeRoles("admin"), simulateMatch);

router.post("/:id/predictions", protect, authorizeRoles("fan"), createPrediction);

router.get("/:id/leaderboard", getLeaderboard);

router.post("/:id/chat", protect, authorizeRoles("fan"), chatRateLimiter, sendChatMessage);

router.post("/:id/ask", protect, askMatch);

module.exports = router;
