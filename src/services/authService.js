import axios from "axios";
import { BASE_URL } from "./apiHelper";

const API_URL = `${BASE_URL}/auth`;

// User Registration
export const registerUser = async (userData) => {
  const response = await axios.post(`${API_URL}/register`, userData);
  return response.data;
};

// User Login
export const loginUser = async (loginData) => {
  const response = await axios.post(`${API_URL}/login`, loginData);
  return response.data;
};

// Password bhul gaye: naya password set karna
export const resetPassword = async (resetData) => {
  const response = await axios.post(`${API_URL}/reset-password`, resetData);
  return response.data;
};