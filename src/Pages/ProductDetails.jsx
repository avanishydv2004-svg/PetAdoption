import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getProductById } from "../services/productService";
import { getApiError } from "../services/apiHelper";
import { useCart } from "../context/CartContext";

const ProductDetails = () => {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMessage, setAddedMessage] = useState(false);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setProduct(await getProductById(id));
        setError("");
      } catch (err) {
        setProduct(null);
        setError(err.response?.status === 404 ? "Product not found." : getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  if (loading) {
    return <p className="not-found">Loading product details...</p>;
  }

  if (error || !product) {
    return (
      <div>
        <p className="not-found">{error || "Product not found."}</p>
        <p className="not-found">
          <Link to="/products" className="back-link">← Back to Products</Link>
        </p>
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart(product, "product");
    setAddedMessage(true);
    setTimeout(() => setAddedMessage(false), 2000);
  };

  return (
    <div className="pet-details">
      <div className="pet-details-image">
        <img src={product.image} alt={product.name} />
      </div>
      <div className="pet-details-info">
        <h1>{product.name}</h1>
        <p><strong>Product ID:</strong> {product.id}</p>
        <p><strong>Category:</strong> {product.category}</p>
        <p><strong>Brand:</strong> {product.brand}</p>
        <p><strong>Price:</strong> ₹{product.fee}</p>
        <p><strong>Status:</strong> {product.status}</p>
        <p><strong>Stock Available:</strong> {product.stock}</p>
        <p className="pet-description">{product.description}</p>

        {addedMessage && <p className="success-text">Added to cart!</p>}

        {product.status === "Available" && product.stock > 0 ? (
          <div className="btn-group">
            <button onClick={handleAddToCart} className="btn-secondary">Add to Cart</button>
          </div>
        ) : (
          <p className="status-adopted">This product is currently out of stock.</p>
        )}

        <Link to="/products" className="back-link">← Back to Products</Link>
      </div>
    </div>
  );
};

export default ProductDetails;