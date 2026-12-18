import axios from "axios";
import { BASE_URL } from "./apiHelper";

const VACCINATION_URL = `${BASE_URL}/vaccination-requests`;

// User ka "Vaccinate My Pet" form
export const createVaccinationRequest = async (vaccinationData) => {
  const response = await axios.post(VACCINATION_URL, vaccinationData);
  return response.data;
};

// Admin: saari requests
export const getAllVaccinationRequests = async () => {
  const response = await axios.get(VACCINATION_URL);
  return response.data;
};

// User: sirf apni requests
export const getUserVaccinationRequests = async (userId) => {
  const response = await axios.get(`${VACCINATION_URL}/user/${userId}`);
  return response.data;
};

// Admin: "Completed" button
export const markAsCompleted = async (id) => {
  const response = await axios.patch(`${VACCINATION_URL}/${id}/complete`);
  return response.data;
};

// User: "Cancel" button
export const cancelVaccinationRequest = async (id, userId) => {
  const response = await axios.patch(`${VACCINATION_URL}/${id}/cancel`, null, {
    params: { userId },
  });
  return response.data;
};