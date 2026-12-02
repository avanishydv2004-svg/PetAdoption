import { useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

const Confirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart } = useCart();
  const data = location.state;

  const productItems = cart.filter((item) => item.itemType === "product");

  if (!data || !data.requests || data.requests.length === 0) {
    return (
      <div className="not-found">
        <p>No confirmation data found.</p>
        <button className="btn-primary" onClick={() => navigate("/")}>Back to Home</button>
      </div>
    );
  }

  const { requests, items = [] } = data;

  const first = requests[0];
  const paymentMode = first.paymentMode;
  const status = first.paymentStatus || "Pending";
  const paymentModeLabel =
    paymentMode === "online" ? "Online Payment (UPI)" : "Pay at Adoption Center";

  const totalFee = requests.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);

  // Breed, age, vaccination cart ki copy se aate hain
  const getExtra = (request) => items.find((item) => item.id === request.petId) || {};

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPass = () => {
    const date = new Date(first.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const content = `
PETADOPT - ADOPTION PASS
--------------------------------
Request ID(s): ${requests.map((r) => r.id).join(", ")}
Date: ${date}

Applicant: ${first.fullName}
Email: ${first.email}
Mobile: ${first.mobile}
Address: ${first.address}

Pets: ${requests
      .map((r) => `${r.petName} (Pet ID: ${r.petId}) x${r.quantity} - Rs. ${r.unitPrice * r.quantity}`)
      .join("; ")}
Total Amount: Rs. ${totalFee}

Payment Mode: ${paymentModeLabel}
${paymentMode === "online" ? `UPI ID: ${first.upiId}` : ""}
Status: ${status}

Pickup Location: PetAdopt Main Center, Plot No. 42, Green Park Road, Near City Mall, Mumbai - 400001
Shelter Contact: +91 98765 43210
Visiting Hours: 10:00 AM to 06:00 PM (Mon - Sat)
    `;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "adoption-pass.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCancel = () => {
    const confirmCancel = window.confirm("Are you sure you want to cancel this order and request a refund?");
    if (confirmCancel) {
      navigate("/dashboard");
    }
  };

  return (
    <div className="confirmation-page">
      <h2 className="confirmation-title">✅ Adoption Confirmed</h2>

      <div className="confirmation-section">
        <h3 className="section-title">👤 Applicant Information</h3>
        <p><strong>Full Name:</strong> {first.fullName}</p>
        <p><strong>Email:</strong> {first.email}</p>
        <p><strong>Mobile Number:</strong> {first.mobile}</p>
        <p><strong>Housing Type:</strong> {first.housingType}</p>
        <p><strong>Has Other Pets:</strong> {first.hasOtherPets}</p>
        <p><strong>Residential Address:</strong> {first.address}</p>
      </div>

      <div className="confirmation-section">
        <h3 className="section-title">🐾 Pet Information</h3>
        {requests.map((r) => {
          const extra = getExtra(r);

          return (
            <div className="pet-info-item" key={r.id}>
              <img src={r.petImage} alt={r.petName} />
              <div className="pet-info-details">
                <strong>{r.petName}{extra.breed ? ` (${extra.breed})` : ""}</strong>
                <p>Request ID: {r.id} | Pet ID: {r.petId}</p>
                <p>{extra.age ? `Age: ${extra.age} | ` : ""}Quantity: {r.quantity}</p>
                {extra.vaccinated !== undefined && (
                  <p>
                    Vaccination:{" "}
                    <span className={extra.vaccinated ? "vaccinated-yes" : "vaccinated-no"}>
                      {extra.vaccinated ? "Vaccinated" : "Not Vaccinated"}
                    </span>
                  </p>
                )}
              </div>
              <span className="pet-info-fee">₹{r.unitPrice * r.quantity}</span>
            </div>
          );
        })}
      </div>

      <div className="payment-status-box">
        <h3 className="section-title">💳 Payment Status Details</h3>
        <p><strong>Payment Mode:</strong> {paymentModeLabel}</p>
        {paymentMode === "online" && <p><strong>UPI ID:</strong> {first.upiId}</p>}
        <p><strong>Total Amount:</strong> ₹{totalFee}</p>
        <p>
          <strong>Status:</strong>{" "}
          <span className={`status-badge ${status === "Paid" ? "status-paid" : "status-reserved"}`}>
            {status.toUpperCase()}
          </span>
        </p>
      </div>

      <div className="pickup-box">
        <h3 className="section-title">📍 Pick-Up Location & Center Address</h3>
        <p><strong>Shelter Address:</strong> PetAdopt Main Center, Plot No. 42, Green Park Road, Near City Mall, Mumbai - 400001</p>
        <p><strong>Shelter Mobile No:</strong> +91 98765 43210</p>
        <p><strong>Visiting Hours:</strong> 10:00 AM to 06:00 PM (Mon - Sat)</p>
        <hr />
        <p><strong>Instructions:</strong> Show this digital pass along with your Govt Photo ID at the counter to receive your pet.</p>
      </div>

      {productItems.length > 0 && (
        <div className="pickup-box">
          <h3 className="section-title">🛒 You Still Have Products in Cart</h3>
          <p>You have {productItems.length} product(s) waiting in your cart. Complete your product order now.</p>
          <button className="btn-primary" onClick={() => navigate("/order-cart")}>
            Order Your Products Now
          </button>
        </div>
      )}

      <div className="confirmation-btn-group">
        <button className="btn-print" onClick={handlePrint}>🖨️ Print / Save PDF</button>
        <button className="btn-download" onClick={handleDownloadPass}>⬇️ Download Pass Proof</button>
        <button className="btn-cancel" onClick={handleCancel}>❌ Cancel Order & Refund</button>
      </div>

      <button className="btn-home-full" onClick={() => navigate("/")}>Back to Home</button>
    </div>
  );
};

export default Confirmation;