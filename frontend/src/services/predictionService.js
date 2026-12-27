import api from "./api";

const MATCH_ID = "demo";

export const submitPrediction = async (prediction) => {
  const response = await api.post(
    `/matches/${MATCH_ID}/predictions`,
    prediction
  );

  return response.data;
};

export const getLeaderboard = async () => {
  const response = await api.get(
    `/matches/${MATCH_ID}/leaderboard`
  );

  return response.data;
};
