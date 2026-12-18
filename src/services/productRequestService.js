import axios from "axios";
import { BASE_URL } from "./apiHelper";

const PRODUCT_REQUEST_URL = `${BASE_URL}/product-requests`;

// Order form submit (har product ki ek request banti hai)
export const createProductOrders = async (orderData) => {
  const response = await axios.post(PRODUCT_REQUEST_URL, orderData);
  return response.data;
};

// Payment
export const payForProductOrders = async (paymentData) => {
  const response = await axios.post(`${PRODUCT_REQUEST_URL}/pay`, paymentData);
  return response.data;
};

// Admin: saari requests
export const getAllProductRequests = async () => {
  const response = await axios.get(PRODUCT_REQUEST_URL);
  return response.data;
};

// User: sirf apni requests
export const getUserProductRequests = async (userId) => {
  const response = await axios.get(`${PRODUCT_REQUEST_URL}/user/${userId}`);
  return response.data;
};

// Admin: "Delivered" button
export const markAsDelivered = async (id) => {
  const response = await axios.patch(`${PRODUCT_REQUEST_URL}/${id}/deliver`);
  return response.data;
};

// User: "Cancel" button
export const cancelProductRequest = async (id, userId) => {
  const response = await axios.patch(`${PRODUCT_REQUEST_URL}/${id}/cancel`, null, {
    params: { userId },
  });
  return response.data;
};