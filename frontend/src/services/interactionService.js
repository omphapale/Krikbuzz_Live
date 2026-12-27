import api from "./api";

const MATCH_ID = "demo";

export const sendChatMessage = async (text) => {
  const response = await api.post(`/matches/${MATCH_ID}/chat`, {
    text,
  });

  return response.data;
};

export const askMatchQuestion = async (question) => {
  const response = await api.post(`/matches/${MATCH_ID}/ask`, {
    question,
  });

  return response.data;
};
