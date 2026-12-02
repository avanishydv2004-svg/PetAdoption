import { useLocation, useNavigate } from "react-router-dom";

const ProductConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const data = location.state;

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
  const paymentModeLabel = paymentMode === "online" ? "Online Payment (UPI)" : "Cash on Delivery";

  const totalFee = requests.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);

  const getExtra = (request) => items.find((item) => item.id === request.productId) || {};

  const handlePrint = () => window.print();

  const handleDownload = () => {
    const date = new Date(first.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const content = `
PETADOPT - PRODUCT ORDER RECEIPT
--------------------------------
Request ID(s): ${requests.map((r) => r.id).join(", ")}
Date: ${date}

Customer: ${first.fullName}
Email: ${first.email}
Mobile: ${first.mobile}
Delivery Address: ${first.address}

Items: ${requests
      .map((r) => `${r.productName} (Product ID: ${r.productId}) x${r.quantity} - Rs. ${r.unitPrice * r.quantity}`)
      .join("; ")}
Total Amount: Rs. ${totalFee}

Payment Mode: ${paymentModeLabel}
${paymentMode === "online" ? `UPI ID: ${first.upiId}` : ""}
Status: ${status}
    `;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "order-receipt.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="confirmation-page">
      <h2 className="confirmation-title">✅ Order Confirmed</h2>

      <div className="confirmation-section">
        <h3 className="section-title">👤 Customer Information</h3>
        <p><strong>Full Name:</strong> {first.fullName}</p>
        <p><strong>Email:</strong> {first.email}</p>
        <p><strong>Mobile Number:</strong> {first.mobile}</p>
        <p><strong>Delivery Address:</strong> {first.address}</p>
      </div>

      <div className="confirmation-section">
        <h3 className="section-title">🛒 Ordered Items</h3>
        {requests.map((r) => {
          const extra = getExtra(r);

          return (
            <div className="pet-info-item" key={r.id}>
              <img src={r.productImage} alt={r.productName} />
              <div className="pet-info-details">
                <strong>{r.productName}</strong>
                <p>Request ID: {r.id} | Product ID: {r.productId}</p>
                <p>{extra.category ? `${extra.category} • ${extra.brand} | ` : ""}Quantity: {r.quantity}</p>
              </div>
              <span className="pet-info-fee">₹{r.unitPrice * r.quantity}</span>
            </div>
          );
        })}
      </div>

      <div className="payment-status-box">
        <h3 className="section-title">💳 Payment Status</h3>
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

      <div className="confirmation-btn-group">
        <button className="btn-print" onClick={handlePrint}>🖨️ Print / Save PDF</button>
        <button className="btn-download" onClick={handleDownload}>⬇️ Download Receipt</button>
      </div>

      <button className="btn-home-full" onClick={() => navigate("/")}>Back to Home</button>
    </div>
  );
};

export default ProductConfirmation;