import { useState, useEffect } from "react";
import { getAllVaccinationRequests, markAsCompleted } from "../../services/vaccinationService";
import { getApiError } from "../../services/apiHelper";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const VaccinationRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setRequests(await getAllVaccinationRequests());
      } catch (error) {
        setPageError(getApiError(error).message);
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, []);

  // "Completed" button: ek baar hone ke baad kuch nahi badalta, cancelled par chalta hi nahi
  const handleComplete = async (request) => {
    if (request.status === "Completed" || request.status === "Cancelled") {
      return;
    }

    try {
      const updated = await markAsCompleted(request.id);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  return (
    <div className="manage-page">
      <h1>Vaccination Requests</h1>

      {pageError && <p className="error-text">{pageError}</p>}
      {loading && <p>Loading requests...</p>}
      {!loading && !pageError && requests.length === 0 && <p>No requests submitted yet.</p>}

      {!loading && requests.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Photo</th>
              <th>Pet</th>
              <th>Submitted By</th>
              <th>Contact</th>
              <th>Vaccine</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => {
              const isCompleted = req.status === "Completed";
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
                  <td>{req.vaccineType}</td>
                  <td>{req.preferredDate}</td>
                  <td
                    className={isCompleted ? "status-approved" : "status-pending"}
                    style={isCancelled ? { color: "var(--accent-red)", fontWeight: "bold" } : undefined}
                  >
                    {isCancelled ? "Cancelled by User" : req.status}
                  </td>
                  <td className="action-cell">
                    <button
                      onClick={() => handleComplete(req)}
                      disabled={isCancelled}
                      className={`toggle-status-btn ${isCompleted ? "toggle-on" : "toggle-off"}`}
                      style={{
                        cursor: isCompleted ? "default" : isCancelled ? "not-allowed" : "pointer",
                        opacity: isCancelled ? 0.5 : 1,
                      }}
                      title={
                        isCancelled
                          ? "Cancelled by the user"
                          : isCompleted
                          ? "Already completed"
                          : "Click to mark as completed"
                      }
                    >
                      {isCancelled ? "Cancelled" : isCompleted ? "Completed" : "Pending"}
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

            <h2 className="confirmation-title">💉 Vaccination Request Details</h2>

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
              <p><strong>Address:</strong> {selectedRequest.address}</p>
              <p><strong>Status:</strong> {selectedRequest.status}</p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">🐕 Pet & Vaccine Details</h3>
              {selectedRequest.image && (
                <img
                  src={selectedRequest.image}
                  alt={selectedRequest.petType}
                  style={{ width: "100%", maxHeight: "280px", objectFit: "cover", borderRadius: "10px", marginBottom: "12px" }}
                />
              )}
              <p><strong>Type:</strong> {selectedRequest.petType}</p>
              <p><strong>Name:</strong> {selectedRequest.petName || "Not given"}</p>
              <p><strong>Approx Age:</strong> {selectedRequest.approxAge}</p>
              <p><strong>Vaccine Type:</strong> {selectedRequest.vaccineType}</p>
              <p><strong>Preferred Date:</strong> {selectedRequest.preferredDate}</p>
              <p><strong>Additional Notes:</strong> {selectedRequest.notes || "None"}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VaccinationRequests;