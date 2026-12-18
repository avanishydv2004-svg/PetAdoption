import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUserAdoptions } from "../services/adoptionService";
import { getUserSurrenderRequests, cancelSurrenderRequest } from "../services/surrenderService";
import { getUserVaccinationRequests, cancelVaccinationRequest } from "../services/vaccinationService";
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

const cancelledStyle = { color: "var(--accent-red)", fontWeight: "bold" };
const cancelButtonStyle = { backgroundColor: "var(--accent-red)", marginTop: "8px" };

const UserDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [surrenders, setSurrenders] = useState([]);
  const [vaccinations, setVaccinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancellingKey, setCancellingKey] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const user = JSON.parse(localStorage.getItem("currentUser"));

      if (!user || !user.id) {
        setError("Please logout and login again.");
        setLoading(false);
        return;
      }

      try {
        const [adoptions, shelterRequests, vaccinationRequests] = await Promise.all([
          getUserAdoptions(user.id),
          getUserSurrenderRequests(user.id),
          getUserVaccinationRequests(user.id),
        ]);

        setRequests(adoptions);
        setSurrenders(shelterRequests);
        setVaccinations(vaccinationRequests);
      } catch (err) {
        setError(getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Shelter request cancel (admin ko "Cancelled by User" dikhega)
  const handleCancelSurrender = async (surrender) => {
    const user = JSON.parse(localStorage.getItem("currentUser"));

    if (!user || !user.id) {
      setCancelError("Please logout and login again.");
      return;
    }

    if (!window.confirm("Cancel this shelter request?")) {
      return;
    }

    setCancellingKey(`surrender-${surrender.id}`);
    setCancelError("");

    try {
      const updated = await cancelSurrenderRequest(surrender.id, user.id);
      setSurrenders((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setCancelError(getApiError(err).message);
    } finally {
      setCancellingKey("");
    }
  };

  // Vaccination request cancel (admin ko "Cancelled by User" dikhega)
  const handleCancelVaccination = async (vaccination) => {
    const user = JSON.parse(localStorage.getItem("currentUser"));

    if (!user || !user.id) {
      setCancelError("Please logout and login again.");
      return;
    }

    if (!window.confirm("Cancel this vaccination request?")) {
      return;
    }

    setCancellingKey(`vaccination-${vaccination.id}`);
    setCancelError("");

    try {
      const updated = await cancelVaccinationRequest(vaccination.id, user.id);
      setVaccinations((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    } catch (err) {
      setCancelError(getApiError(err).message);
    } finally {
      setCancellingKey("");
    }
  };

  return (
    <div className="dashboard">
      <div className="manage-header">
        <h2>Send a Pet to Shelter</h2>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link to="/surrender-pet" className="btn-primary">
            🐾 Send a Pet to Shelter
          </Link>
          <Link to="/vaccination-request" className="btn-primary">
            💉 Vaccinate My Pet
          </Link>
        </div>
      </div>

      {loading && <p className="not-found">Loading your dashboard...</p>}
      {!loading && error && <p className="not-found">{error}</p>}
      {!loading && !error && cancelError && <p className="error-text">{cancelError}</p>}

      {!loading && !error && (
        <>
          <h3 className="dashboard-h2">Your Shelter Submissions</h3>
          {surrenders.length === 0 ? (
            <p>You haven't sent any pet to the shelter yet.</p>
          ) : (
            <div className="requests-list">
              {surrenders.map((s) => {
                const received = s.status === "Reviewed";
                const isCancelled = s.status === "Cancelled";
                const canCancel = s.status === "Pending";
                const key = `surrender-${s.id}`;

                return (
                  <div className="request-card" key={s.id}>
                    {s.image ? (
                      <img
                        src={s.image}
                        alt={s.petType}
                        style={{ flexShrink: 0 }}
                      />
                    ) : (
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
                    )}
                    <div className="request-info">
                      <h3>
                        {s.petType}
                        {s.petName ? ` (${s.petName})` : ""}
                      </h3>
                      <p>Request ID: {s.id}</p>
                      <p>Submitted on: {formatDate(s.createdAt)}</p>
                      <p>Approx Age: {s.approxAge}</p>
                      <p>Location: {s.foundLocation}</p>
                      <p
                        className={received ? "status-approved" : "status-pending"}
                        style={isCancelled ? cancelledStyle : undefined}
                      >
                        {isCancelled
                          ? "✖ You cancelled this request"
                          : received
                          ? "✅ Shelter has received your pet"
                          : "⏳ Submitted - waiting for the shelter to receive the pet"}
                      </p>
                      {canCancel && (
                        <button
                          onClick={() => handleCancelSurrender(s)}
                          disabled={cancellingKey === key}
                          className="btn-view-details"
                          style={cancelButtonStyle}
                        >
                          {cancellingKey === key ? "Cancelling..." : "✖ Cancel Request"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h3 className="dashboard-h2" style={{ marginTop: "35px" }}>
            Your Vaccination Requests
          </h3>
          {vaccinations.length === 0 ? (
            <p>You haven't requested any vaccination yet.</p>
          ) : (
            <div className="requests-list">
              {vaccinations.map((v) => {
                const done = v.status === "Completed";
                const isCancelled = v.status === "Cancelled";
                const canCancel = v.status === "Pending";
                const key = `vaccination-${v.id}`;

                return (
                  <div className="request-card" key={v.id}>
                    {v.image ? (
                      <img
                        src={v.image}
                        alt={v.petType}
                        style={{ flexShrink: 0 }}
                      />
                    ) : (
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
                        💉
                      </div>
                    )}
                    <div className="request-info">
                      <h3>
                        {v.petType}
                        {v.petName ? ` (${v.petName})` : ""}
                      </h3>
                      <p>Request ID: {v.id}</p>
                      <p>Submitted on: {formatDate(v.createdAt)}</p>
                      <p>Vaccine: {v.vaccineType}</p>
                      <p>Preferred Date: {v.preferredDate}</p>
                      <p
                        className={done ? "status-approved" : "status-pending"}
                        style={isCancelled ? cancelledStyle : undefined}
                      >
                        Status: {v.status}
                      </p>
                      {canCancel && (
                        <button
                          onClick={() => handleCancelVaccination(v)}
                          disabled={cancellingKey === key}
                          className="btn-view-details"
                          style={cancelButtonStyle}
                        >
                          {cancellingKey === key ? "Cancelling..." : "✖ Cancel Request"}
                        </button>
                      )}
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
                    <p
                      className={getStatusClass(req.status)}
                      style={req.status === "Cancelled" ? cancelledStyle : undefined}
                    >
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