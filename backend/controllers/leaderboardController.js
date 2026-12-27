const Prediction = require("../models/Prediction");

const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" }
        }
      },
      { $sort: { totalPoints: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          points: "$totalPoints"
        }
      }
    ]);

    res.status(200).json({
      leaderboard: leaderboard.map((user, index) => ({
        rank: index + 1,
        ...user
      }))
    });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({ message: "Failed to fetch leaderboard" });
  }
};

module.exports = { getLeaderboard };