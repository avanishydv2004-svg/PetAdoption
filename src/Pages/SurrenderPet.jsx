import { useState } from "react";
import { useNavigate } from "react-router-dom";
import petTypes from "../data/petTypes";
import { createSurrenderRequest } from "../services/surrenderService";
import { getApiError } from "../services/apiHelper";

const FORM_FIELDS = [
  "petType",
  "petName",
  "approxAge",
  "foundLocation",
  "contactNumber",
  "reason",
  "notes",
  "image",
];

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

const SurrenderPet = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentUser"));

  const [formData, setFormData] = useState({
    petType: petTypes[0] || "Dog",
    petName: "",
    approxAge: "",
    foundLocation: "",
    contactNumber: "",
    reason: "",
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

    if (!formData.foundLocation.trim()) {
      newErrors.foundLocation = "Location is required";
    }

    if (formData.contactNumber.length !== 10 || !/^\d+$/.test(formData.contactNumber)) {
      newErrors.contactNumber = "Enter a valid 10-digit contact number";
    }

    if (!formData.reason.trim()) {
      newErrors.reason = "Reason is required";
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
      const saved = await createSurrenderRequest({ userId: user.id, ...formData });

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
PETADOPT - SURRENDER / STRAY ANIMAL REQUEST
--------------------------------
Request ID: ${submittedRequest.id}
Date: ${date}
Submitted By: ${submittedRequest.submittedBy}
Contact Number: ${submittedRequest.contactNumber}

Animal Type: ${submittedRequest.petType}
Pet Name: ${submittedRequest.petName || "Unknown"}
Approximate Age: ${submittedRequest.approxAge}
Location: ${submittedRequest.foundLocation}
Reason: ${submittedRequest.reason}
Additional Notes: ${submittedRequest.notes || "None"}

Status: ${submittedRequest.status}
    `;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `surrender-request-${submittedRequest.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (success) {
    return (
      <div className="payment-success">
        <h2>✅ Request Submitted!</h2>
        <p>Thank you for reaching out. Our shelter team will review your request and contact you soon.</p>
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
        <h2>Send a Pet to Adoption Shelter</h2>
        <p className="hint-text">
          If you have a pet you can no longer care for, or found a stray animal, fill this form and our shelter team will get in touch.
        </p>

        <label className="field-label">Animal Type</label>
        <select name="petType" value={formData.petType} onChange={handleChange}>
          {[...petTypes, "Other"].map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        {errors.petType && <p className="error-text">{errors.petType}</p>}

        <label className="field-label">Pet Name (if known)</label>
        <input
          type="text"
          name="petName"
          placeholder="e.g. Unknown / Tommy"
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

        <label className="field-label">Location / Address</label>
        <textarea
          name="foundLocation"
          placeholder="Where the animal is currently / found"
          value={formData.foundLocation}
          onChange={handleChange}
          rows="3"
        />
        {errors.foundLocation && <p className="error-text">{errors.foundLocation}</p>}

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

        <label className="field-label">Reason</label>
        <textarea
          name="reason"
          placeholder="Why are you surrendering this pet / reporting this stray?"
          value={formData.reason}
          onChange={handleChange}
          rows="3"
        />
        {errors.reason && <p className="error-text">{errors.reason}</p>}

        <label className="field-label">Additional Notes (optional)</label>
        <textarea
          name="notes"
          placeholder="Health condition, behavior, anything else useful"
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

export default SurrenderPet;