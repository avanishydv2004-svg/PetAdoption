import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import { resetPassword } from "../services/authService";
import { getApiError } from "../services/apiHelper";

const EyeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onChange" });

  const newPassword = watch("newPassword");

  const onSubmit = async (data) => {
    setServerError("");

    try {
      // confirmPassword backend ko nahi jata
      await resetPassword({
        username: data.username,
        email: data.email,
        mobile: data.mobile,
        newPassword: data.newPassword,
      });

      navigate("/login", { state: { passwordReset: true } });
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
    <div className="form-container">
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} autoComplete="off">
        <h2>Forgot Password</h2>
        <p className="hint-text">
          Enter the username, email and mobile number you used while registering, then set a new password.
        </p>

        <label className="field-label">Username</label>
        <input
          type="text"
          placeholder="Username"
          autoComplete="off"
          {...register("username", { required: "Username is required" })}
        />
        {errors.username && <p className="error-text">{errors.username.message}</p>}

        <label className="field-label">Registered Email Address</label>
        <input
          type="email"
          placeholder="Email"
          autoComplete="off"
          {...register("email", {
            required: "Email is required",
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: "Enter a valid email address",
            },
          })}
        />
        {errors.email && <p className="error-text">{errors.email.message}</p>}

        <label className="field-label">Registered Mobile Number</label>
        <input
          type="tel"
          placeholder="Mobile Number"
          maxLength="10"
          autoComplete="off"
          {...register("mobile", {
            required: "Mobile number is required",
            pattern: {
              value: /^[6-9][0-9]{9}$/,
              message: "Enter a valid 10-digit mobile number",
            },
          })}
        />
        {errors.mobile && <p className="error-text">{errors.mobile.message}</p>}

        <label className="field-label">New Password</label>
        <div className="password-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="New Password"
            autoComplete="new-password"
            {...register("newPassword", {
              required: "New password is required",
              minLength: { value: 8, message: "Password must be at least 8 characters" },
              validate: {
                firstCapital: (value) =>
                  /^[A-Z]/.test(value) || "First letter of password must be a capital letter",
                hasSpecial: (value) =>
                  /[^A-Za-z0-9\s]/.test(value) || "Password must have at least one special symbol (@ # $ ! etc.)",
              },
            })}
          />
          <span className="password-eye-icon" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </span>
        </div>
        {errors.newPassword && <p className="error-text">{errors.newPassword.message}</p>}
        <p className="hint-text">
          Min 8 characters, first letter capital, at least one special symbol (@ # $ ! etc.)
        </p>

        <label className="field-label">Confirm New Password</label>
        <div className="password-wrapper">
          <input
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Confirm New Password"
            autoComplete="new-password"
            {...register("confirmPassword", {
              required: "Please confirm your password",
              validate: (value) => value === newPassword || "Passwords do not match",
            })}
          />
          <span className="password-eye-icon" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
            {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
          </span>
        </div>
        {errors.confirmPassword && <p className="error-text">{errors.confirmPassword.message}</p>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Resetting..." : "Reset Password"}
        </button>

        {serverError && <p className="error-text">{serverError}</p>}

        <p>
          Remembered your password? <Link to="/login">Back to Login</Link>
        </p>
      </form>
    </div>
  );
};

export default ForgotPassword;