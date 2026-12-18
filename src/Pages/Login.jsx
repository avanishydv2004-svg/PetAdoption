import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { loginUser } from "../services/authService";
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

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onChange" });

  const onSubmit = async (data) => {
    setServerError("");

    try {
      const user = await loginUser({
        username: data.username,
        password: data.password,
      });

      // Backend ADMIN / USER bhejta hai, baaki project "admin" / "user" maanta hai
      const currentUser = { ...user, role: user.role.toLowerCase() };
      localStorage.setItem("currentUser", JSON.stringify(currentUser));

      navigate(currentUser.role === "admin" ? "/admin" : "/");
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
        <h2>Login</h2>

        {location.state?.registered && (
          <p className="success-text">Registration successful! Please login.</p>
        )}

        {location.state?.passwordReset && (
          <p className="success-text">Password reset successful! Please login with your new password.</p>
        )}

        <label className="field-label">Username</label>
        <input
          type="text"
          placeholder="Username"
          autoComplete="off"
          {...register("username", { required: "Username is required" })}
        />
        {errors.username && <p className="error-text">{errors.username.message}</p>}

        <label className="field-label">Password</label>
        <div className="password-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            autoComplete="new-password"
            {...register("password", { required: "Password is required" })}
          />
          <span className="password-eye-icon" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </span>
        </div>
        {errors.password && <p className="error-text">{errors.password.message}</p>}

        <p style={{ textAlign: "right", margin: "0" }}>
          <Link to="/forgot-password">Forgot Password?</Link>
        </p>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
        </button>

        {serverError && <p className="error-text">{serverError}</p>}

        <p>
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;