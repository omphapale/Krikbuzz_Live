
const Match = require("../models/Match");
const Chat = require("../models/Chat");
const { moderateMessage } = require("../services/chatModeration");
const { broadcastChat } = require("../services/websocket");

const sendChatMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const matchId = req.params.id;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty"
      });
    }

    if (text.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters"
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    // AI moderation before saving or broadcasting
    let isAllowed;

    try {
      isAllowed = await moderateMessage(text.trim());
    } catch (error) {
      return res.status(503).json({
        message: "Chat moderation is temporarily unavailable"
      });
    }

    if (!isAllowed) {
      return res.status(422).json({
        message: "Message rejected by AI moderation"
      });
    }

    // Save approved message
    const chatMessage = await Chat.create({
      matchId,
      userId: req.user._id,
      userName: req.user.name,
      text: text.trim()
    });

    // Broadcast to connected fans
    broadcastChat(chatMessage.toObject());

    return res.status(201).json({
      message: "Chat message sent successfully",
      chat: chatMessage
    });

  } catch (error) {
    console.error("Chat error:", error);

    return res.status(500).json({
      message: "Failed to send chat message"
    });
  }
};

module.exports = { sendChatMessage };
