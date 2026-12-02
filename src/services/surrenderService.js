import axios from "axios";
import { BASE_URL } from "./apiHelper";

const SURRENDER_URL = `${BASE_URL}/surrender-requests`;

// User ka "Send a Pet to Shelter" form
export const createSurrenderRequest = async (surrenderData) => {
  const response = await axios.post(SURRENDER_URL, surrenderData);
  return response.data;
};

// Admin: saari requests
export const getAllSurrenderRequests = async () => {
  const response = await axios.get(SURRENDER_URL);
  return response.data;
};

// User: sirf apni requests
export const getUserSurrenderRequests = async (userId) => {
  const response = await axios.get(`${SURRENDER_URL}/user/${userId}`);
  return response.data;
};

// Admin: "Reviewed" button
export const markAsReviewed = async (id) => {
  const response = await axios.patch(`${SURRENDER_URL}/${id}/review`);
  return response.data;
};