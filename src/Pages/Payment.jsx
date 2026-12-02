import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { payForAdoptions } from "../services/adoptionService";
import { getApiError } from "../services/apiHelper";

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, clearCartByType, syncCart } = useCart();
  const user = JSON.parse(localStorage.getItem("currentUser"));

  // Adopt form submit hone par backend ki bani hui requests yahan aati hain
  const requests = location.state?.requests || [];

  const [paymentMethod, setPaymentMethod] = useState("online");
  const [upiId, setUpiId] = useState("");
  const [upiError, setUpiError] = useState("");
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
    setUpiError("");
    setPayError("");

    if (paymentMethod === "online" && !/^[\w.-]+@[\w.-]+$/.test(upiId)) {
      setUpiError("Enter a valid UPI ID (e.g. name@upi)");
      return;
    }

    setPaying(true);

    try {
      const paid = await payForAdoptions({
        userId: user.id,
        requestIds: requests.map((r) => r.id),
        paymentMode: paymentMethod,
        upiId: paymentMethod === "online" ? upiId : null,
      });

      // Pet ki jaankari (breed, age, vaccination) confirmation page ke liye
      const items = cart.filter((item) => item.itemType === "pet");

      clearCartByType("pet");
      navigate("/confirmation", { state: { requests: paid, items } });
    } catch (error) {
      const { fieldErrors, message } = getApiError(error);

      if (fieldErrors.upiId) {
        setUpiError(fieldErrors.upiId);
      }

      const otherMessages = Object.entries(fieldErrors)
        .filter(([field]) => field !== "upiId")
        .map(([, msg]) => msg);

      setPayError([message, ...otherMessages].filter(Boolean).join(" "));

      // Price ya stock badla ho to cart taaza kar do
      syncCart().catch(() => {});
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
              <span>{r.petName} - Qty: {r.quantity}</span>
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
            <span>💳 <strong>Online Payment (Pay Now via UPI)</strong></span>
          </div>
          <p className="payment-option-desc">
            Complete payment now using Google Pay, PhonePe, Paytm or BHIM UPI ID.
          </p>
          {paymentMethod === "online" && (
            <div className="upi-input-group">
              <label className="field-label">Enter UPI ID</label>
              <input
                type="text"
                placeholder="e.g. mobileNumber@ybl / username@upi"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  setUpiError("");
                }}
              />
              {upiError && <p className="error-text">{upiError}</p>}
            </div>
          )}
        </label>

        <label className={`payment-option ${paymentMethod === "reserve" ? "payment-option-active" : ""}`}>
          <div className="payment-option-header">
            <input
              type="radio"
              name="paymentMethod"
              value="reserve"
              checked={paymentMethod === "reserve"}
              onChange={() => setPaymentMethod("reserve")}
            />
            <span>🏠 <strong>Pay at Adoption Center (Reserve Pet)</strong></span>
          </div>
          <p className="payment-option-desc">
            Pet will be reserved in your name ("Booked"). Visit our center, meet the pet, and pay directly on location.
          </p>
        </label>

        {payError && <p className="error-text">{payError}</p>}

        <div className="payment-btn-group">
          <button onClick={handlePayment} className="btn-pay" disabled={paying}>
            {paying ? "Processing..." : "Pay & Complete Adoption"}
          </button>
          <button onClick={() => navigate(-1)} className="btn-back-form" disabled={paying}>
            Back to Form
          </button>
        </div>
      </div>
    </div>
  );
};

export default Payment;