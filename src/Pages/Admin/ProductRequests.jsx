import { useState, useEffect } from "react";
import { getAllProductRequests, markAsDelivered } from "../../services/productRequestService";
import { getApiError } from "../../services/apiHelper";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getPaymentBadge = (paymentStatus) => {
  if (paymentStatus === "Paid") {
    return { label: "PAID", color: "var(--accent-green)" };
  }
  if (paymentStatus === "Cash on Delivery") {
    return { label: "CASH ON DELIVERY", color: "var(--accent-yellow)" };
  }
  return { label: "NOT PAID", color: "var(--accent-red)" };
};

const ProductRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [productIdSearch, setProductIdSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setRequests(await getAllProductRequests());
      } catch (error) {
        setPageError(getApiError(error).message);
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, []);

  // "Delivered" button: ek baar hone ke baad kuch nahi badalta
  const handleDeliver = async (request) => {
    if (request.status === "Delivered") {
      return;
    }

    try {
      const updated = await markAsDelivered(request.id);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  const filteredRequests = requests.filter((req) => {
    const matchesProductId =
      productIdSearch.trim() === "" ||
      String(req.productId).includes(productIdSearch.trim());

    const isDelivered = req.status === "Delivered";
    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Delivered" && isDelivered) ||
      (statusFilter === "Pending" && !isDelivered);

    return matchesProductId && matchesStatus;
  });

  return (
    <div className="manage-page">
      <h1>Manage Product Requests</h1>

      <div className="filters">
        <input
          type="text"
          placeholder="Search by Product ID..."
          value={productIdSearch}
          onChange={(e) => setProductIdSearch(e.target.value)}
        />

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Status</option>
          <option value="Delivered">Delivered</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {pageError && <p className="error-text">{pageError}</p>}
      {loading && <p>Loading requests...</p>}
      {!loading && !pageError && requests.length === 0 && <p>No product requests yet.</p>}
      {!loading && requests.length > 0 && filteredRequests.length === 0 && (
        <p>No requests match your search.</p>
      )}

      {!loading && filteredRequests.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Product ID</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((req) => {
              const isDelivered = req.status === "Delivered";
              const canDeliver = Boolean(req.paymentStatus);
              const badge = getPaymentBadge(req.paymentStatus);

              return (
                <tr key={req.id}>
                  <td>
                    <img src={req.productImage} alt={req.productName} className="table-img" /> {req.productName}
                  </td>
                  <td><strong>{req.productId}</strong></td>
                  <td>{req.fullName}</td>
                  <td>{req.mobile}</td>
                  <td>{req.address}</td>
                  <td>
                    <span className="status-badge" style={{ backgroundColor: badge.color }}>
                      {badge.label}
                    </span>
                  </td>
                  <td className={isDelivered ? "status-approved" : "status-pending"}>
                    {isDelivered ? "Delivered" : "Pending"}
                  </td>
                  <td className="action-cell">
                    <button
                      onClick={() => handleDeliver(req)}
                      disabled={!isDelivered && !canDeliver}
                      className={`toggle-status-btn ${isDelivered ? "toggle-on" : "toggle-off"}`}
                      style={{
                        cursor: isDelivered ? "default" : canDeliver ? "pointer" : "not-allowed",
                        opacity: !isDelivered && !canDeliver ? 0.5 : 1,
                      }}
                      title={
                        isDelivered
                          ? "Already delivered"
                          : canDeliver
                          ? "Click to mark as delivered"
                          : "Payment not completed yet"
                      }
                    >
                      {isDelivered ? "Delivered" : "Pending"}
                    </button>
                    <button onClick={() => setSelectedRequest(req)} className="btn-view-details">
                      View Details
                    </button>
                    {!isDelivered && !canDeliver && (
                      <small style={{ width: "100%", fontSize: "11px", color: "var(--text-faint)" }}>
                        Waiting for payment
                      </small>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedRequest(null)}>✕</button>

            <h2 className="confirmation-title">🛒 Product Order Details</h2>

            <div className="confirmation-section">
              <h3 className="section-title">👤 Customer Information</h3>
              <p><strong>Request ID:</strong> {selectedRequest.id}</p>
              <p><strong>Date:</strong> {formatDate(selectedRequest.createdAt)}</p>
              <p><strong>Full Name:</strong> {selectedRequest.fullName}</p>
              <p><strong>Email:</strong> {selectedRequest.email}</p>
              <p><strong>Mobile Number:</strong> {selectedRequest.mobile}</p>
              <p><strong>Delivery Address:</strong> {selectedRequest.address}</p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">🛒 Product Information</h3>
              <div className="pet-info-item">
                <img src={selectedRequest.productImage} alt={selectedRequest.productName} />
                <div className="pet-info-details">
                  <strong>{selectedRequest.productName}</strong>
                  <p>Product ID: {selectedRequest.productId}</p>
                  <p>Quantity: {selectedRequest.quantity}</p>
                  <p>Price per item (at purchase): ₹{selectedRequest.unitPrice}</p>
                </div>
                <span className="pet-info-fee">
                  ₹{selectedRequest.unitPrice * selectedRequest.quantity}
                </span>
              </div>
            </div>

            <div className="payment-status-box">
              <h3 className="section-title">💳 Payment Status Details</h3>
              {selectedRequest.paymentMode ? (
                <>
                  <p>
                    <strong>Payment Mode:</strong>{" "}
                    {selectedRequest.paymentMode === "online"
                      ? "Online Payment (UPI)"
                      : "Cash on Delivery"}
                  </p>
                  {selectedRequest.paymentMode === "online" && (
                    <p><strong>UPI ID:</strong> {selectedRequest.upiId}</p>
                  )}
                  <p>
                    <strong>Payment Status:</strong>{" "}
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getPaymentBadge(selectedRequest.paymentStatus).color }}
                    >
                      {getPaymentBadge(selectedRequest.paymentStatus).label}
                    </span>
                  </p>
                </>
              ) : (
                <p>Payment not completed yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductRequests;