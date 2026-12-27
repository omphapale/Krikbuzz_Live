const messageTracker = new Map();

const chatRateLimiter = (req, res, next) => {
  const userId = req.user._id.toString();
  const now = Date.now();

  const userMessages = messageTracker.get(userId) || [];

  const recentMessages = userMessages.filter(
    (timestamp) => now - timestamp < 10000
  );

  if (recentMessages.length >= 5) {
    return res.status(429).json({
      message: "Rate limit exceeded. Maximum 5 messages per 10 seconds."
    });
  }

  recentMessages.push(now);
  messageTracker.set(userId, recentMessages);

  next();
};

export default chatRateLimiter 