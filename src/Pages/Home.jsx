import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAllPets } from "../services/petService";
import { getApiError } from "../services/apiHelper";
import { useSearch } from "../context/SearchContext";

// Home par kitne pets dikhane hain
const FEATURED_COUNT = 7;

const Home = () => {
  const navigate = useNavigate();
  const { setSearchTerm, setTypeFilters, setVaccinationFilter } = useSearch();

  const [featuredPets, setFeaturedPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPets = async () => {
      try {
        const data = await getAllPets();
        // Pehle 7 available pets
        setFeaturedPets(
          data.filter((pet) => pet.status === "Available").slice(0, FEATURED_COUNT)
        );
      } catch (err) {
        setError(getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadPets();
  }, []);

  // Pet par click: usi type ke saare pets ki list (Pets page) khulti hai
  const openRelatedPets = (pet) => {
    setSearchTerm("");
    setVaccinationFilter("All");
    setTypeFilters([pet.type]);
    navigate("/pets");
  };

  return (
    <div className="home-container">
      <section className="hero">
        <div className="hero-text">
          <h1>Find Your Perfect Companion</h1>
          <p>Adopt a pet today and give them a loving forever home.</p>
          <Link to="/pets" className="btn-primary">Browse Pets</Link>
        </div>
      </section>

      <section className="featured-section">
        <h2>Featured Pets</h2>

        {loading && <p className="not-found">Loading pets...</p>}
        {!loading && error && <p className="not-found">{error}</p>}
        {!loading && !error && featuredPets.length === 0 && (
          <p className="not-found">No pets available right now.</p>
        )}

        <div className="pets-grid">
          {featuredPets.map((pet) => (
            <div
              className="pet-card"
              key={pet.id}
              role="button"
              tabIndex={0}
              style={{ cursor: "pointer" }}
              title={`See all ${pet.type} pets`}
              onClick={() => openRelatedPets(pet)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  openRelatedPets(pet);
                }
              }}
            >
              <img src={pet.image} alt={pet.name} />
              <h3>{pet.name}</h3>
              <p>{pet.breed} • {pet.age}</p>
              <Link
                to={`/pets/${pet.id}`}
                className="btn-secondary"
                onClick={(e) => e.stopPropagation()}
              >
                View Details
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="how-it-works">
        <h2>How It Works</h2>
        <div className="steps">
          <div className="step">
            <h3>1. Browse</h3>
            <p>Explore pets available for adoption near you.</p>
          </div>
          <div className="step">
            <h3>2. Apply</h3>
            <p>Fill out an adoption form for the pet you love.</p>
          </div>
          <div className="step">
            <h3>3. Adopt</h3>
            <p>Complete the process and bring your new friend home.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;