import { useState, useEffect } from "react";
import { getAllAdoptions, markAsAdopted } from "../../services/adoptionService";
import { getApiError } from "../../services/apiHelper";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// Cancel hui request par payment badge bhi "CANCELLED" dikhta hai
const getPaymentBadge = (request) => {
  if (request.status === "Cancelled") {
    return { label: "CANCELLED", color: "var(--accent-red)" };
  }
  if (request.paymentStatus === "Paid") {
    return { label: "PAID", color: "var(--accent-green)" };
  }
  if (request.paymentStatus === "Reserved") {
    return { label: "RESERVED", color: "var(--accent-yellow)" };
  }
  return { label: "NOT PAID", color: "var(--accent-red)" };
};

const ManageRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [petIdSearch, setPetIdSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setRequests(await getAllAdoptions());
      } catch (error) {
        setPageError(getApiError(error).message);
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, []);

  // "Adopted" button: ek baar hone ke baad kuch nahi badalta, cancelled par chalta hi nahi
  const handleAdopt = async (request) => {
    if (request.status === "Adopted" || request.status === "Cancelled") {
      return;
    }

    try {
      const updated = await markAsAdopted(request.id);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  const filteredRequests = requests.filter((req) => {
    const matchesPetId =
      petIdSearch.trim() === "" || String(req.petId).includes(petIdSearch.trim());

    const isAdopted = req.status === "Adopted";
    const isCancelled = req.status === "Cancelled";
    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Adopted" && isAdopted) ||
      (statusFilter === "Not Adopted" && !isAdopted && !isCancelled) ||
      (statusFilter === "Cancelled" && isCancelled);

    return matchesPetId && matchesStatus;
  });

  return (
    <div className="manage-page">
      <h1>Manage Adoption Requests</h1>

      <div className="filters">
        <input
          type="text"
          placeholder="Search by Pet ID..."
          value={petIdSearch}
          onChange={(e) => setPetIdSearch(e.target.value)}
        />

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Status</option>
          <option value="Adopted">Adopted</option>
          <option value="Not Adopted">Not Adopted</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {pageError && <p className="error-text">{pageError}</p>}
      {loading && <p>Loading requests...</p>}
      {!loading && !pageError && requests.length === 0 && <p>No adoption requests yet.</p>}
      {!loading && requests.length > 0 && filteredRequests.length === 0 && (
        <p>No requests match your search.</p>
      )}

      {!loading && filteredRequests.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Pet</th>
              <th>Pet ID</th>
              <th>Applicant</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((req) => {
              const isAdopted = req.status === "Adopted";
              const isCancelled = req.status === "Cancelled";
              const canAdopt = Boolean(req.paymentStatus) && !isCancelled;
              const badge = getPaymentBadge(req);

              return (
                <tr key={req.id}>
                  <td>
                    <img src={req.petImage} alt={req.petName} className="table-img" /> {req.petName}
                  </td>
                  <td><strong>{req.petId}</strong></td>
                  <td>{req.fullName}</td>
                  <td>{req.mobile}</td>
                  <td>{req.address}</td>
                  <td>
                    <span className="status-badge" style={{ backgroundColor: badge.color }}>
                      {badge.label}
                    </span>
                  </td>
                  <td
                    className={isAdopted ? "status-approved" : "status-pending"}
                    style={isCancelled ? { color: "var(--accent-red)", fontWeight: "bold" } : undefined}
                  >
                    {isCancelled ? "Cancelled by User" : isAdopted ? "Adopted" : "Not Adopted"}
                  </td>
                  <td className="action-cell">
                    <button
                      onClick={() => handleAdopt(req)}
                      disabled={isCancelled || (!isAdopted && !canAdopt)}
                      className={`toggle-status-btn ${isAdopted ? "toggle-on" : "toggle-off"}`}
                      style={{
                        cursor: isAdopted ? "default" : canAdopt ? "pointer" : "not-allowed",
                        opacity: !isAdopted && !canAdopt ? 0.5 : 1,
                      }}
                      title={
                        isCancelled
                          ? "Cancelled by the user"
                          : isAdopted
                          ? "Already adopted"
                          : canAdopt
                          ? "Click to mark as adopted"
                          : "Payment not completed yet"
                      }
                    >
                      {isCancelled ? "Cancelled" : isAdopted ? "Adopted" : "Not Adopted"}
                    </button>
                    <button onClick={() => setSelectedRequest(req)} className="btn-view-details">
                      View Details
                    </button>
                    {!isAdopted && !canAdopt && !isCancelled && (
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

            <h2 className="confirmation-title">✅ Adoption Details</h2>

            {selectedRequest.status === "Cancelled" && (
              <p style={{ color: "var(--accent-red)", fontWeight: "bold" }}>
                ✖ This request was cancelled by the user.
              </p>
            )}

            <div className="confirmation-section">
              <h3 className="section-title">👤 Applicant Information</h3>
              <p><strong>Request ID:</strong> {selectedRequest.id}</p>
              <p><strong>Date:</strong> {formatDate(selectedRequest.createdAt)}</p>
              <p><strong>Full Name:</strong> {selectedRequest.fullName}</p>
              <p><strong>Email:</strong> {selectedRequest.email}</p>
              <p><strong>Mobile Number:</strong> {selectedRequest.mobile}</p>
              <p><strong>Housing Type:</strong> {selectedRequest.housingType}</p>
              <p><strong>Has Other Pets:</strong> {selectedRequest.hasOtherPets}</p>
              <p><strong>Residential Address:</strong> {selectedRequest.address}</p>
              <p><strong>Reason:</strong> {selectedRequest.reason}</p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">🐾 Pet Information</h3>
              <div className="pet-info-item">
                <img src={selectedRequest.petImage} alt={selectedRequest.petName} />
                <div className="pet-info-details">
                  <strong>{selectedRequest.petName}</strong>
                  <p>Pet ID: {selectedRequest.petId}</p>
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
                      ? "Online Payment (Razorpay)"
                      : "Pay at Adoption Center"}
                  </p>
                  {selectedRequest.paymentMode === "online" && (
                    <p><strong>Payment ID:</strong> {selectedRequest.upiId}</p>
                  )}
                  <p>
                    <strong>Payment Status:</strong>{" "}
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getPaymentBadge(selectedRequest).color }}
                    >
                      {getPaymentBadge(selectedRequest).label}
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

export default ManageRequests;