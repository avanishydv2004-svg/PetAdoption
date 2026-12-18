import axios from "axios";
import { BASE_URL } from "./apiHelper";

const ADOPTION_URL = `${BASE_URL}/adoptions`;

// Adopt form submit (har pet ki ek request banti hai)
export const createAdoptionRequests = async (adoptionData) => {
  const response = await axios.post(ADOPTION_URL, adoptionData);
  return response.data;
};

// Payment
export const payForAdoptions = async (paymentData) => {
  const response = await axios.post(`${ADOPTION_URL}/pay`, paymentData);
  return response.data;
};

// Admin: saari requests
export const getAllAdoptions = async () => {
  const response = await axios.get(ADOPTION_URL);
  return response.data;
};

// User: sirf apni requests
export const getUserAdoptions = async (userId) => {
  const response = await axios.get(`${ADOPTION_URL}/user/${userId}`);
  return response.data;
};

// Admin: "Adopted" button
export const markAsAdopted = async (id) => {
  const response = await axios.patch(`${ADOPTION_URL}/${id}/adopt`);
  return response.data;
};

// User: "Cancel" button
export const cancelAdoption = async (id, userId) => {
  const response = await axios.patch(`${ADOPTION_URL}/${id}/cancel`, null, {
    params: { userId },
  });
  return response.data;
};