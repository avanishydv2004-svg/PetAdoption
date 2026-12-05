import { useState } from "react";
import { useForm } from "react-hook-form";
import { updateProfile } from "../services/userService";
import { getApiError } from "../services/apiHelper";

const lockedStyle = { opacity: 0.7, cursor: "not-allowed" };

const ProfileModal = ({ user, onClose }) => {
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      email: user.email || "",
      mobile: user.mobile || "",
      address: user.address || "",
    },
  });

  const onSubmit = async (data) => {
    setServerError("");
    setSuccess("");

    try {
      const updated = await updateProfile(user.id, {
        email: data.email,
        mobile: data.mobile,
        address: data.address,
      });

      // Sirf ye 3 cheezein badlo, role aur baaki waisa hi rahe
      const stored = JSON.parse(localStorage.getItem("currentUser"));
      const newUser = {
        ...stored,
        email: updated.email,
        mobile: updated.mobile,
        address: updated.address,
      };
      localStorage.setItem("currentUser", JSON.stringify(newUser));

      setSuccess("Profile updated successfully");
    } catch (error) {
      const { fieldErrors, message } = getApiError(error);

      // Galti usi input ke niche dikhegi
      Object.entries(fieldErrors).forEach(([field, msg]) => {
        setError(field, { type: "server", message: msg });
      });

      if (message) {
        setServerError(message);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: "460px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose}>✕</button>

        <form
          className="auth-form"
          style={{ boxShadow: "none", padding: 0, maxWidth: "none", background: "transparent" }}
          onSubmit={handleSubmit(onSubmit)}
        >
          <h2>👤 My Profile</h2>

          <label className="field-label">Username</label>
          <input type="text" value={user.username || ""} disabled style={lockedStyle} readOnly />

          <label className="field-label">Email Address</label>
          <input
            type="email"
            placeholder="Email"
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email address",
              },
            })}
          />
          {errors.email && <p className="error-text">{errors.email.message}</p>}

          <label className="field-label">Mobile Number</label>
          <input
            type="tel"
            placeholder="Mobile Number"
            maxLength="10"
            {...register("mobile", {
              required: "Mobile number is required",
              pattern: {
                value: /^[6-9][0-9]{9}$/,
                message: "Enter a valid 10-digit mobile number",
              },
            })}
          />
          {errors.mobile && <p className="error-text">{errors.mobile.message}</p>}

          <label className="field-label">Address</label>
          <textarea
            rows="3"
            placeholder="Address"
            {...register("address", {
              required: "Address is required",
              minLength: { value: 5, message: "Address must be at least 5 characters" },
            })}
          />
          {errors.address && <p className="error-text">{errors.address.message}</p>}

          <label className="field-label">Password</label>
          <input type="password" value="********" disabled style={lockedStyle} readOnly />

          <p className="hint-text">Username and password cannot be changed.</p>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>

          {serverError && <p className="error-text">{serverError}</p>}
          {success && (
            <div className="success-text" style={{ textAlign: "center" }}>
              {success}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ProfileModal;