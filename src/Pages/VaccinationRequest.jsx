import { useState } from "react";
import { useNavigate } from "react-router-dom";
import petTypes from "../data/petTypes";
import { createVaccinationRequest } from "../services/vaccinationService";
import { getApiError } from "../services/apiHelper";

const VACCINE_TYPES = ["Rabies", "DHPP", "Other"];

const FORM_FIELDS = [
  "petType",
  "petName",
  "approxAge",
  "vaccineType",
  "preferredDate",
  "contactNumber",
  "address",
  "notes",
  "image",
];

const lockedStyle = { opacity: 0.7, cursor: "not-allowed" };

// Aaj ki date (yyyy-MM-dd), taaki purani date na chuni ja sake
const getToday = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

// Photo ko chhota karke (max 800px) text me badalta hai, taaki database halka rahe
const readAndResizeImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const maxSize = 800;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };

      img.onerror = () => reject(new Error("Invalid image"));
      img.src = reader.result;
    };

    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

const VaccinationRequest = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentUser"));

  // Contact aur address user ki profile se apne aap bhar jate hain
  const [formData, setFormData] = useState({
    petType: petTypes[0] || "Dog",
    petName: "",
    approxAge: "",
    vaccineType: VACCINE_TYPES[0],
    preferredDate: "",
    contactNumber: (user?.mobile || "").replace(/\D/g, "").slice(0, 10),
    address: user?.address || "",
    notes: "",
    image: "",
  });
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];

    if (!file) {
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFormData((prev) => ({ ...prev, image: "" }));
      setErrors((prev) => ({ ...prev, image: "Only JPG, PNG or WEBP photo is allowed" }));
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormData((prev) => ({ ...prev, image: "" }));
      setErrors((prev) => ({ ...prev, image: "Photo must be smaller than 5 MB" }));
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await readAndResizeImage(file);
      setFormData((prev) => ({ ...prev, image: dataUrl }));
      setErrors((prev) => ({ ...prev, image: "" }));
    } catch {
      setFormData((prev) => ({ ...prev, image: "" }));
      setErrors((prev) => ({ ...prev, image: "Could not read this photo, try another one" }));
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPageError("");

    const newErrors = {};

    if (!formData.approxAge.trim()) {
      newErrors.approxAge = "Approximate age is required";
    }

    if (!formData.preferredDate) {
      newErrors.preferredDate = "Preferred date is required";
    } else if (formData.preferredDate < getToday()) {
      newErrors.preferredDate = "Date cannot be in the past";
    }

    if (formData.contactNumber.length !== 10 || !/^\d+$/.test(formData.contactNumber)) {
      newErrors.contactNumber = "Enter a valid 10-digit contact number";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    if (!formData.image) {
      newErrors.image = "Pet photo is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!user || !user.id) {
      setPageError("Please logout and login again.");
      return;
    }

    setSubmitting(true);

    try {
      const saved = await createVaccinationRequest({ userId: user.id, ...formData });

      setSubmittedRequest(saved);
      setSuccess(true);
    } catch (error) {
      const { fieldErrors, message } = getApiError(error);

      const formErrors = {};
      const otherMessages = [];

      Object.entries(fieldErrors).forEach(([field, msg]) => {
        if (FORM_FIELDS.includes(field)) {
          formErrors[field] = msg;
        } else {
          otherMessages.push(msg);
        }
      });

      setErrors(formErrors);
      setPageError([message, ...otherMessages].filter(Boolean).join(" "));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = () => {
    const date = new Date(submittedRequest.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const content = `
PETADOPT - PET VACCINATION REQUEST
--------------------------------
Request ID: ${submittedRequest.id}
Date: ${date}
Submitted By: ${submittedRequest.submittedBy}
Contact Number: ${submittedRequest.contactNumber}
Address: ${submittedRequest.address}

Animal Type: ${submittedRequest.petType}
Pet Name: ${submittedRequest.petName || "Not given"}
Approximate Age: ${submittedRequest.approxAge}
Vaccine Type: ${submittedRequest.vaccineType}
Preferred Date: ${submittedRequest.preferredDate}
Additional Notes: ${submittedRequest.notes || "None"}

Status: ${submittedRequest.status}
    `;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vaccination-request-${submittedRequest.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (success) {
    return (
      <div className="payment-success">
        <h2>✅ Request Submitted!</h2>
        <p>Thank you. Our team will review your vaccination request and contact you soon.</p>
        <p>Your Request ID: {submittedRequest.id}</p>
        <div className="btn-group" style={{ justifyContent: "center" }}>
          <button onClick={handleDownload} className="btn-secondary">
            ⬇️ Download Confirmation
          </button>
          <button onClick={() => navigate("/dashboard")} className="btn-primary">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="form-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Vaccinate My Pet</h2>
        <p className="hint-text">
          Fill this form to book a vaccination for your pet. Our team will review it and contact you.
        </p>

        <label className="field-label">Your Name</label>
        <input type="text" value={user?.username || ""} disabled readOnly style={lockedStyle} />

        <label className="field-label">Animal Type</label>
        <select name="petType" value={formData.petType} onChange={handleChange}>
          {[...petTypes, "Other"].map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        {errors.petType && <p className="error-text">{errors.petType}</p>}

        <label className="field-label">Pet Name (optional)</label>
        <input
          type="text"
          name="petName"
          placeholder="e.g. Tommy"
          value={formData.petName}
          onChange={handleChange}
        />
        {errors.petName && <p className="error-text">{errors.petName}</p>}

        <label className="field-label">Approximate Age</label>
        <input
          type="text"
          name="approxAge"
          placeholder="e.g. 1 year, 6 months"
          value={formData.approxAge}
          onChange={handleChange}
        />
        {errors.approxAge && <p className="error-text">{errors.approxAge}</p>}

        <label className="field-label">Vaccine Type</label>
        <select name="vaccineType" value={formData.vaccineType} onChange={handleChange}>
          {VACCINE_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        {errors.vaccineType && <p className="error-text">{errors.vaccineType}</p>}

        <label className="field-label">Preferred Date</label>
        <input
          type="date"
          name="preferredDate"
          min={getToday()}
          value={formData.preferredDate}
          onChange={handleChange}
        />
        {errors.preferredDate && <p className="error-text">{errors.preferredDate}</p>}

        <label className="field-label">Your Contact Number</label>
        <input
          type="tel"
          name="contactNumber"
          placeholder="10-digit mobile number"
          value={formData.contactNumber}
          onChange={handleChange}
          maxLength="10"
        />
        {errors.contactNumber && <p className="error-text">{errors.contactNumber}</p>}

        <label className="field-label">Address</label>
        <textarea
          name="address"
          placeholder="Where should the vaccination be done"
          value={formData.address}
          onChange={handleChange}
          rows="3"
        />
        {errors.address && <p className="error-text">{errors.address}</p>}

        <label className="field-label">Additional Notes (optional)</label>
        <textarea
          name="notes"
          placeholder="Health condition, last vaccine date, anything else useful"
          value={formData.notes}
          onChange={handleChange}
          rows="2"
        />
        {errors.notes && <p className="error-text">{errors.notes}</p>}

        <label className="field-label">Pet Photo (required)</label>
        <input type="file" accept="image/png, image/jpeg, image/webp" onChange={handleImageChange} />
        {formData.image && (
          <img
            src={formData.image}
            alt="Pet preview"
            style={{ width: "100%", maxHeight: "220px", objectFit: "cover", borderRadius: "10px" }}
          />
        )}
        {errors.image && <p className="error-text">{errors.image}</p>}

        {pageError && <p className="error-text">{pageError}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Request"}
        </button>
      </form>
    </div>
  );
};

export default VaccinationRequest;