import axios from "axios";
import { BASE_URL } from "./apiHelper";

const DASHBOARD_URL = `${BASE_URL}/dashboard`;

// Admin Dashboard ke 8 numbers
export const getDashboardStats = async () => {
  const response = await axios.get(`${DASHBOARD_URL}/stats`);
  return response.data;
};