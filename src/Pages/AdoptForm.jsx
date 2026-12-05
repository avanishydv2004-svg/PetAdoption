import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { createAdoptionRequests } from "../services/adoptionService";
import { getApiError } from "../services/apiHelper";

const FORM_FIELDS = ["fullName", "email", "mobile", "address", "reason"];

const AdoptForm = () => {
  const navigate = useNavigate();
  const { cart, syncCart } = useCart();
  const user = JSON.parse(localStorage.getItem("currentUser"));

  // Adoption me sirf pets jayenge (products Order form se)
  const petsToAdopt = cart.filter((item) => item.itemType === "pet");

  // Login wale user ki details form me pehle se bhar do (user badal bhi sakta hai)
  const [formData, setFormData] = useState({
    fullName: user?.username || "",
    email: user?.email || "",
    mobile: user?.mobile || "",
    address: user?.address || "",
    housingType: "My Own House",
    hasOtherPets: "No",
    reason: "I want to give this pet a loving and caring home.",
  });
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState("");
  const [notices, setNotices] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Form khulte hi taaza price aur stock lao
  useEffect(() => {
    let active = true;

    syncCart()
      .then((list) => {
        if (active) {
          setNotices(list);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPageError("");

    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(formData.email)) {
      newErrors.email = "Enter a valid email address";
    }

    if (formData.mobile.length !== 10 || !/^\d+$/.test(formData.mobile)) {
      newErrors.mobile = "Enter a valid 10-digit mobile number";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Residential address is required";
    }

    if (!formData.reason.trim()) {
      newErrors.reason = "Please tell us why you want to adopt";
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
      const requests = await createAdoptionRequests({
        userId: user.id,
        ...formData,
        items: petsToAdopt.map((pet) => ({ itemId: pet.id, quantity: pet.quantity })),
      });

      navigate("/payment-cart", { state: { requests } });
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

      // Stock ya price badla ho to cart taaza kar do
      syncCart().then(setNotices).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (petsToAdopt.length === 0) {
    return (
      <div className="not-found">
        <p>No pets in your cart to adopt.</p>
        <Link to="/cart" className="btn-primary">Go to Cart</Link>
      </div>
    );
  }

  const totalFee = petsToAdopt.reduce((sum, p) => sum + p.fee * p.quantity, 0);

  return (
    <div className="form-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Adopt Selected Pets</h2>

        <div className="adopt-pet-list">
          {petsToAdopt.map((p) => (
            <div className="adopt-pet-mini" key={p.id}>
              <img src={p.image} alt={p.name} />
              <span>{p.name} x{p.quantity} (₹{p.fee * p.quantity})</span>
            </div>
          ))}
        </div>

        <p className="hint-text">Total Adoption Fee: ₹{totalFee}</p>

        {notices.length > 0 && (
          <div className="pickup-box">
            <h3 className="section-title">⚠️ Cart Updated</h3>
            {notices.map((notice, index) => (
              <p key={index}>{notice}</p>
            ))}
          </div>
        )}

        <label className="field-label">Full Name</label>
        <input
          type="text"
          name="fullName"
          placeholder="Enter your full name"
          value={formData.fullName}
          onChange={handleChange}
        />
        {errors.fullName && <p className="error-text">{errors.fullName}</p>}

        <label className="field-label">Email Address</label>
        <input
          type="email"
          name="email"
          placeholder="Enter email address"
          value={formData.email}
          onChange={handleChange}
        />
        {errors.email && <p className="error-text">{errors.email}</p>}

        <label className="field-label">Mobile Number</label>
        <input
          type="tel"
          name="mobile"
          placeholder="Enter 10-digit mobile number"
          value={formData.mobile}
          onChange={handleChange}
          maxLength="10"
        />
        {errors.mobile && <p className="error-text">{errors.mobile}</p>}

        <label className="field-label">Residential Address</label>
        <textarea
          name="address"
          placeholder="Enter complete address"
          value={formData.address}
          onChange={handleChange}
          rows="3"
        />
        {errors.address && <p className="error-text">{errors.address}</p>}

        <label className="field-label">Housing Type</label>
        <select name="housingType" value={formData.housingType} onChange={handleChange}>
          <option value="My Own House">My Own House</option>
          <option value="Rented House">Rented House</option>
          <option value="Apartment">Apartment</option>
          <option value="Farm House">Farm House</option>
        </select>

        <label className="field-label">Do you have other pets?</label>
        <select name="hasOtherPets" value={formData.hasOtherPets} onChange={handleChange}>
          <option value="No">No</option>
          <option value="Yes">Yes</option>
        </select>

        <label className="field-label">Why do you want to adopt?</label>
        <textarea
          name="reason"
          placeholder="Briefly state your reason for adoption"
          value={formData.reason}
          onChange={handleChange}
          rows="3"
        />
        {errors.reason && <p className="error-text">{errors.reason}</p>}

        {pageError && <p className="error-text">{pageError}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit & Proceed to Payment"}
        </button>
      </form>
    </div>
  );
};

export default AdoptForm;