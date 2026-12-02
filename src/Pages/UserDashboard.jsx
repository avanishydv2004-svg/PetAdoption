import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUserAdoptions } from "../services/adoptionService";
import { getUserSurrenderRequests } from "../services/surrenderService";
import { getApiError } from "../services/apiHelper";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// User ke liye "Adopted" achhi baat hai, isliye green. Baaki sab orange.
const getStatusClass = (status) =>
  status === "Adopted" || status === "Approved" ? "status-approved" : "status-pending";

const UserDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [surrenders, setSurrenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const user = JSON.parse(localStorage.getItem("currentUser"));

      if (!user || !user.id) {
        setError("Please logout and login again.");
        setLoading(false);
        return;
      }

      try {
        const [adoptions, shelterRequests] = await Promise.all([
          getUserAdoptions(user.id),
          getUserSurrenderRequests(user.id),
        ]);

        setRequests(adoptions);
        setSurrenders(shelterRequests);
      } catch (err) {
        setError(getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  return (
    <div className="dashboard">
      <div className="manage-header">
        <h2>Send a Pet to Shelter</h2>
        <Link to="/surrender-pet" className="btn-primary">
          🐾 Send a Pet to Shelter
        </Link>
      </div>

      {loading && <p className="not-found">Loading your dashboard...</p>}
      {!loading && error && <p className="not-found">{error}</p>}

      {!loading && !error && (
        <>
          <h3 className="dashboard-h2">Your Shelter Submissions</h3>
          {surrenders.length === 0 ? (
            <p>You haven't sent any pet to the shelter yet.</p>
          ) : (
            <div className="requests-list">
              {surrenders.map((s) => {
                const received = s.status === "Reviewed";

                return (
                  <div className="request-card" key={s.id}>
                    <div
                      style={{
                        width: "80px",
                        height: "80px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "36px",
                        background: "var(--chip-bg)",
                        borderRadius: "10px",
                        flexShrink: 0,
                      }}
                    >
                      🐾
                    </div>
                    <div className="request-info">
                      <h3>
                        {s.petType}
                        {s.petName ? ` (${s.petName})` : ""}
                      </h3>
                      <p>Request ID: {s.id}</p>
                      <p>Submitted on: {formatDate(s.createdAt)}</p>
                      <p>Approx Age: {s.approxAge}</p>
                      <p>Location: {s.foundLocation}</p>
                      <p className={received ? "status-approved" : "status-pending"}>
                        {received
                          ? "✅ Shelter has received your pet"
                          : "⏳ Submitted - waiting for the shelter to receive the pet"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h2 style={{ marginTop: "35px" }}>Your Adoption Requests</h2>
          {requests.length === 0 ? (
            <p>You haven't applied for any pet adoption yet.</p>
          ) : (
            <div className="requests-list">
              {requests.map((req) => (
                <div className="request-card" key={req.id}>
                  <img src={req.petImage} alt={req.petName} />
                  <div className="request-info">
                    <h3>{req.petName}</h3>
                    <p>Pet ID: {req.petId}</p>
                    <p>Applicant: {req.fullName}</p>
                    <p>Phone: {req.mobile}</p>
                    <p>Payment: {req.paymentStatus || "Not completed"}</p>
                    <p className={getStatusClass(req.status)}>
                      Status: {req.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default UserDashboard;