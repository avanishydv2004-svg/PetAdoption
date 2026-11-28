import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const UserDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [surrenders, setSurrenders] = useState([]);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    const myKey = user?.email || user?.username;

    const allRequests = JSON.parse(localStorage.getItem("adoptionRequests") || "[]");
    setRequests(allRequests.filter((r) => r.userEmail === myKey));

    const allSurrenders = JSON.parse(localStorage.getItem("surrenderRequests") || "[]");
    setSurrenders(
      allSurrenders.filter((r) => r.userEmail === myKey).sort((a, b) => b.id - a.id)
    );
  }, []);

  return (
    <div className="dashboard">
      <div className="manage-header">
        <h2>Send a Pet to Shelter</h2>
        <Link to="/surrender-pet" className="btn-primary">
          🐾 Send a Pet to Shelter
        </Link>
      </div>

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
                  <p>Submitted on: {formatDate(s.id)}</p>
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
                <p>Applicant: {req.fullName}</p>
                <p>Phone: {req.mobile}</p>
                <p className={`status-${req.status.toLowerCase()}`}>
                  Status: {req.status}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserDashboard;