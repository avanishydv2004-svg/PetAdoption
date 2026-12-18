import { useState, useEffect } from "react";
import { getAllSurrenderRequests, markAsReviewed } from "../../services/surrenderService";
import { getApiError } from "../../services/apiHelper";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const SurrenderRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setRequests(await getAllSurrenderRequests());
      } catch (error) {
        setPageError(getApiError(error).message);
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, []);

  // "Reviewed" button: ek baar hone ke baad kuch nahi badalta, cancelled par chalta hi nahi
  const handleReview = async (request) => {
    if (request.status === "Reviewed" || request.status === "Cancelled") {
      return;
    }

    try {
      const updated = await markAsReviewed(request.id);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  return (
    <div className="manage-page">
      <h1>Surrendered / Stray Animal Requests</h1>

      {pageError && <p className="error-text">{pageError}</p>}
      {loading && <p>Loading requests...</p>}
      {!loading && !pageError && requests.length === 0 && <p>No requests submitted yet.</p>}

      {!loading && requests.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Photo</th>
              <th>Animal</th>
              <th>Submitted By</th>
              <th>Contact</th>
              <th>Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => {
              const isReviewed = req.status === "Reviewed";
              const isCancelled = req.status === "Cancelled";

              return (
                <tr key={req.id}>
                  <td><strong>{req.id}</strong></td>
                  <td>
                    {req.image ? (
                      <img src={req.image} alt={req.petType} className="table-img" />
                    ) : (
                      <span>No photo</span>
                    )}
                  </td>
                  <td>
                    {req.petType} {req.petName ? `(${req.petName})` : ""}
                  </td>
                  <td>{req.submittedBy}</td>
                  <td>{req.contactNumber}</td>
                  <td>{req.foundLocation}</td>
                  <td
                    className={isReviewed ? "status-approved" : "status-pending"}
                    style={isCancelled ? { color: "var(--accent-red)", fontWeight: "bold" } : undefined}
                  >
                    {isCancelled ? "Cancelled by User" : req.status}
                  </td>
                  <td className="action-cell">
                    <button
                      onClick={() => handleReview(req)}
                      disabled={isCancelled}
                      className={`toggle-status-btn ${isReviewed ? "toggle-on" : "toggle-off"}`}
                      style={{
                        cursor: isReviewed ? "default" : isCancelled ? "not-allowed" : "pointer",
                        opacity: isCancelled ? 0.5 : 1,
                      }}
                      title={
                        isCancelled
                          ? "Cancelled by the user"
                          : isReviewed
                          ? "Already reviewed"
                          : "Click to mark as reviewed"
                      }
                    >
                      {isCancelled ? "Cancelled" : isReviewed ? "Reviewed" : "Pending"}
                    </button>
                    <button onClick={() => setSelectedRequest(req)} className="btn-view-details">
                      View Details
                    </button>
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

            <h2 className="confirmation-title">🐾 Surrender Request Details</h2>

            {selectedRequest.status === "Cancelled" && (
              <p style={{ color: "var(--accent-red)", fontWeight: "bold" }}>
                ✖ This request was cancelled by the user.
              </p>
            )}

            <div className="confirmation-section">
              <h3 className="section-title">📋 Submission Info</h3>
              <p><strong>Request ID:</strong> {selectedRequest.id}</p>
              <p><strong>Date:</strong> {formatDate(selectedRequest.createdAt)}</p>
              <p><strong>Submitted By:</strong> {selectedRequest.submittedBy}</p>
              <p><strong>Contact Number:</strong> {selectedRequest.contactNumber}</p>
              <p><strong>Status:</strong> {selectedRequest.status}</p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">🐕 Animal Details</h3>
              {selectedRequest.image && (
                <img
                  src={selectedRequest.image}
                  alt={selectedRequest.petType}
                  style={{ width: "100%", maxHeight: "280px", objectFit: "cover", borderRadius: "10px", marginBottom: "12px" }}
                />
              )}
              <p><strong>Type:</strong> {selectedRequest.petType}</p>
              <p><strong>Name:</strong> {selectedRequest.petName || "Unknown"}</p>
              <p><strong>Approx Age:</strong> {selectedRequest.approxAge}</p>
              <p><strong>Location:</strong> {selectedRequest.foundLocation}</p>
              <p><strong>Reason:</strong> {selectedRequest.reason}</p>
              <p><strong>Additional Notes:</strong> {selectedRequest.notes || "None"}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SurrenderRequests;