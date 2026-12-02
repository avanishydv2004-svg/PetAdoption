import axios from "axios";
import { BASE_URL } from "./apiHelper";

const PRODUCT_URL = `${BASE_URL}/products`;

// Get All Products
export const getAllProducts = async () => {
  const response = await axios.get(PRODUCT_URL);
  return response.data;
};

// Get Product By ID
export const getProductById = async (id) => {
  const response = await axios.get(`${PRODUCT_URL}/${id}`);
  return response.data;
};

// Add New Product (Admin)
export const createProduct = async (productData) => {
  const response = await axios.post(PRODUCT_URL, productData);
  return response.data;
};

// Update Product (Admin)
export const updateProduct = async (id, productData) => {
  const response = await axios.put(`${PRODUCT_URL}/${id}`, productData);
  return response.data;
};

// Delete Product (Admin)
export const deleteProduct = async (id) => {
  const response = await axios.delete(`${PRODUCT_URL}/${id}`);
  return response.data;
};