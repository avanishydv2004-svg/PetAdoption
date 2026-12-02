import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getPetById } from "../services/petService";
import { getApiError } from "../services/apiHelper";
import { useCart } from "../context/CartContext";

const PetDetails = () => {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMessage, setAddedMessage] = useState(false);

  useEffect(() => {
    const loadPet = async () => {
      try {
        setPet(await getPetById(id));
        setError("");
      } catch (err) {
        setPet(null);
        setError(err.response?.status === 404 ? "Pet not found." : getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadPet();
  }, [id]);

  if (loading) {
    return <p className="not-found">Loading pet details...</p>;
  }

  if (error || !pet) {
    return (
      <div>
        <p className="not-found">{error || "Pet not found."}</p>
        <p className="not-found">
          <Link to="/pets" className="back-link">← Back to Pets</Link>
        </p>
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart(pet);
    setAddedMessage(true);
    setTimeout(() => setAddedMessage(false), 2000);
  };

  return (
    <div className="pet-details">
      <div className="pet-details-image">
        <img src={pet.image} alt={pet.name} />
      </div>
      <div className="pet-details-info">
        <h1>{pet.name}</h1>
        <p><strong>Pet ID:</strong> {pet.id}</p>
        <p><strong>Type:</strong> {pet.type}</p>
        <p><strong>Breed:</strong> {pet.breed}</p>
        <p><strong>Age:</strong> {pet.age}</p>
        <p><strong>Gender:</strong> {pet.gender}</p>
        <p><strong>Location:</strong> {pet.location}</p>
        <p><strong>Adoption Fee:</strong> ₹{pet.fee}</p>
        <p><strong>Status:</strong> {pet.status}</p>
        <p>
          <strong>Vaccination:</strong>{" "}
          <span className={pet.vaccinated ? "vaccinated-yes" : "vaccinated-no"}>
            {pet.vaccinated ? "✅ Vaccinated" : "❌ Not Vaccinated"}
          </span>
        </p>
        <p className="pet-description">{pet.description}</p>

        {addedMessage && <p className="success-text">Added to cart!</p>}

        {pet.status === "Available" && pet.stock > 0 ? (
          <div className="btn-group">
            <button onClick={handleAddToCart} className="btn-secondary">Add to Cart</button>
          </div>
        ) : (
          <p className="status-adopted">This pet has already been adopted.</p>
        )}

        <Link to="/pets" className="back-link">← Back to Pets</Link>
      </div>
    </div>
  );
};

export default PetDetails;