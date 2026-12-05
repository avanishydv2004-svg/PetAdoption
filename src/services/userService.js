import axios from "axios";
import { BASE_URL } from "./apiHelper";

const API_URL = `${BASE_URL}/users`;

// Profile update (sirf email, mobile, address)
export const updateProfile = async (userId, data) => {
  const response = await axios.put(`${API_URL}/${userId}`, data);
  return response.data;
};