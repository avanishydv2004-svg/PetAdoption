// Backend ka address (ek hi jagah, badalna ho to sirf yahin badalna hoga)
export const BASE_URL = "http://localhost:8080/api";

// Backend ke error ko simple form me badalta hai:
//   fieldErrors -> { email: "This email is already registered" }  (input ke niche dikhane ke liye)
//   message     -> baaki errors, ya server band hone ka message
export const getApiError = (error) => {
  if (!error.response) {
    return {
      fieldErrors: {},
      message: "Cannot connect to the server. Please make sure the backend is running.",
    };
  }

  const data = error.response.data || {};

  return {
    fieldErrors: data.errors || {},
    message: data.message || (data.errors ? "" : "Something went wrong. Please try again."),
  };
};