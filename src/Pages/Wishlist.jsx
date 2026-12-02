import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { getApiError } from "../services/apiHelper";

const Wishlist = () => {
  const { wishlist, removeFromWishlist, syncWishlist } = useWishlist();
  const { addToCart } = useCart();

  const [notices, setNotices] = useState([]);
  const [syncError, setSyncError] = useState("");
  const [addedKey, setAddedKey] = useState(null);

  // Page khulte hi backend se taaza price aur stock lao
  useEffect(() => {
    let active = true;

    syncWishlist()
      .then((list) => {
        if (active) {
          setNotices(list);
          setSyncError("");
        }
      })
      .catch((error) => {
        if (active) {
          setSyncError(getApiError(error).message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const isAvailable = (item) => item.status === "Available" && item.stock > 0;

  const handleAddToCart = (item) => {
    addToCart(item, item.itemType);

    const key = `${item.itemType}-${item.id}`;
    setAddedKey(key);
    setTimeout(() => setAddedKey(null), 1500);
  };

  return (
    <div className="pets-page">
      <h1>Your Wishlist</h1>

      {syncError && <p className="error-text">{syncError}</p>}

      {notices.length > 0 && (
        <div className="pickup-box">
          <h3 className="section-title">⚠️ Wishlist Updated</h3>
          {notices.map((notice, index) => (
            <p key={index}>{notice}</p>
          ))}
        </div>
      )}

      {wishlist.length === 0 ? (
        <div className="empty-cart">
          <p>Your wishlist is empty.</p>
          <Link to="/pets" className="btn-primary">Browse Pets</Link>
        </div>
      ) : (
        <div className="pets-grid">
          {wishlist.map((item) => {
            const key = `${item.itemType}-${item.id}`;

            return (
              <div className="pet-card" key={key}>
                <div className="wishlist-img-wrapper">
                  <img src={item.image} alt={item.name} />
                  <button
                    className="wishlist-heart-btn active"
                    onClick={() => removeFromWishlist(item.id, item.itemType)}
                    title="Remove from wishlist"
                  >
                    ❤️
                  </button>
                </div>
                <h3>{item.name}</h3>
                <p>
                  {item.itemType === "pet"
                    ? `${item.breed} • ${item.age}`
                    : `${item.category} • ${item.brand}`}
                </p>
                <p><strong>₹{item.fee}</strong></p>
                <div className="btn-group" style={{ justifyContent: "center" }}>
                  {isAvailable(item) ? (
                    <button onClick={() => handleAddToCart(item)} className="btn-secondary">
                      {addedKey === key ? "Added ✓" : "Add to Cart"}
                    </button>
                  ) : (
                    <p className="status-adopted">
                      {item.itemType === "pet" ? "Already adopted" : "Out of Stock"}
                    </p>
                  )}
                  <Link
                    to={item.itemType === "pet" ? `/pets/${item.id}` : `/products/${item.id}`}
                    className="btn-secondary"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Wishlist;