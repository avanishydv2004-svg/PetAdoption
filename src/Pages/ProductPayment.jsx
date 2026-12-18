import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { payForProductOrders } from "../services/productRequestService";
import { createProductPaymentOrder, openRazorpayCheckout } from "../services/paymentService";
import { getApiError } from "../services/apiHelper";

const ProductPayment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, clearCartByType, syncCart } = useCart();
  const user = JSON.parse(localStorage.getItem("currentUser"));

  // Order form submit hone par backend ki bani hui requests yahan aati hain
  const requests = location.state?.requests || [];

  const [paymentMethod, setPaymentMethod] = useState("online");
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);

  if (requests.length === 0) {
    return (
      <div className="not-found">
        <p>No order data found.</p>
        <Link to="/cart" className="btn-primary">Go to Cart</Link>
      </div>
    );
  }

  const totalFee = requests.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);

  const handlePayment = async () => {
    setPayError("");
    setPaying(true);

    try {
      const requestIds = requests.map((r) => r.id);
      let razorpayDetails = {};

      if (paymentMethod === "online") {
        // 1. Backend se Razorpay order banwao
        const order = await createProductPaymentOrder({ userId: user.id, requestIds });

        // 2. Razorpay popup kholo (card / UPI / net banking)
        const response = await openRazorpayCheckout({
          order,
          user,
          description: "Pet product order",
        });

        razorpayDetails = {
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        };
      }

      // 3. Backend payment verify karke order pakka karta hai
      const paid = await payForProductOrders({
        userId: user.id,
        requestIds,
        paymentMode: paymentMethod,
        ...razorpayDetails,
      });

      // Product ki jaankari (category, brand) confirmation page ke liye
      const items = cart.filter((item) => item.itemType === "product");

      clearCartByType("product");
      navigate("/product-confirmation", { state: { requests: paid, items } });
    } catch (error) {
      if (error.isPaymentError) {
        setPayError(error.message);
      } else {
        const { fieldErrors, message } = getApiError(error);
        const otherMessages = Object.values(fieldErrors);

        setPayError([message, ...otherMessages].filter(Boolean).join(" "));

        // Price ya stock badla ho to cart taaza kar do
        syncCart().catch(() => {});
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="form-container">
      <div className="payment-page">
        <h2>Select Payment Option</h2>

        <div className="order-summary-box">
          <h3>Order Summary:</h3>
          {requests.map((r) => (
            <div className="order-item" key={r.id}>
              <span>{r.productName} - Qty: {r.quantity}</span>
              <span>₹{r.unitPrice * r.quantity}</span>
            </div>
          ))}
          <div className="order-total">
            <span>Total Payable Amount:</span>
            <span>₹{totalFee}</span>
          </div>
        </div>

        <h3 className="payment-heading">Choose Payment Method:</h3>

        <label className={`payment-option ${paymentMethod === "online" ? "payment-option-active" : ""}`}>
          <div className="payment-option-header">
            <input
              type="radio"
              name="paymentMethod"
              value="online"
              checked={paymentMethod === "online"}
              onChange={() => setPaymentMethod("online")}
            />
            <span>💳 <strong>Online Payment (Razorpay)</strong></span>
          </div>
          <p className="payment-option-desc">
            Pay securely now using UPI, Debit/Credit Card or Net Banking. A Razorpay payment window will open.
          </p>
        </label>

        <label className={`payment-option ${paymentMethod === "cod" ? "payment-option-active" : ""}`}>
          <div className="payment-option-header">
            <input
              type="radio"
              name="paymentMethod"
              value="cod"
              checked={paymentMethod === "cod"}
              onChange={() => setPaymentMethod("cod")}
            />
            <span>💵 <strong>Cash on Delivery</strong></span>
          </div>
          <p className="payment-option-desc">
            Pay in cash when your order is delivered to your address.
          </p>
        </label>

        {payError && <p className="error-text">{payError}</p>}

        <div className="payment-btn-group">
          <button onClick={handlePayment} className="btn-pay" disabled={paying}>
            {paying ? "Processing..." : "Pay & Place Order"}
          </button>
          <button onClick={() => navigate(-1)} className="btn-back-form" disabled={paying}>
            Back to Form
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductPayment;