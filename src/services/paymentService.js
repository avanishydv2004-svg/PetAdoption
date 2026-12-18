import axios from "axios";
import { BASE_URL } from "./apiHelper";

const PAYMENT_URL = `${BASE_URL}/payments`;

// Backend se Razorpay order banwana (adoption)
export const createAdoptionPaymentOrder = async (data) => {
  const response = await axios.post(`${PAYMENT_URL}/adoption-order`, data);
  return response.data;
};

// Backend se Razorpay order banwana (product)
export const createProductPaymentOrder = async (data) => {
  const response = await axios.post(`${PAYMENT_URL}/product-order`, data);
  return response.data;
};

// Razorpay ki script ek hi baar load hoti hai
const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      const error = new Error("Could not load Razorpay. Please check your internet connection.");
      error.isPaymentError = true;
      reject(error);
    };
    document.body.appendChild(script);
  });

// Razorpay ka popup kholta hai.
// Payment ho jaye to { razorpay_order_id, razorpay_payment_id, razorpay_signature } deta hai.
// User popup band kar de to error deta hai (error.isPaymentError = true).
export const openRazorpayCheckout = async ({ order, user, description }) => {
  await loadRazorpayScript();

  return new Promise((resolve, reject) => {
    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: "Adoptio",
      description,
      prefill: {
        name: user.username,
        email: user.email,
        contact: user.mobile,
      },
      theme: { color: "#E8734A" },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => {
          const error = new Error("Payment was cancelled. No money was deducted. You can try again.");
          error.isPaymentError = true;
          reject(error);
        },
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  });
};