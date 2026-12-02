import axios from "axios";
import { BASE_URL } from "./apiHelper";

const PET_URL = `${BASE_URL}/pets`;

// Get All Pets
export const getAllPets = async () => {
  const response = await axios.get(PET_URL);
  return response.data;
};

// Get Pet By ID
export const getPetById = async (id) => {
  const response = await axios.get(`${PET_URL}/${id}`);
  return response.data;
};

// Add New Pet (Admin)
export const createPet = async (petData) => {
  const response = await axios.post(PET_URL, petData);
  return response.data;
};

// Update Pet (Admin)
export const updatePet = async (id, petData) => {
  const response = await axios.put(`${PET_URL}/${id}`, petData);
  return response.data;
};

// Delete Pet (Admin)
export const deletePet = async (id) => {
  const response = await axios.delete(`${PET_URL}/${id}`);
  return response.data;
};