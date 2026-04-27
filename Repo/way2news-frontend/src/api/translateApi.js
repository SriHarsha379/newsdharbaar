import API from "./axios"; // your existing axios instance

export const translateArticle = async (payload) => {
  const response = await API.post("/translate", payload);
  return response.data;
};
