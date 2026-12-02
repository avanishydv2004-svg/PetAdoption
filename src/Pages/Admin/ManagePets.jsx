import { useState, useEffect } from "react";
import petTypes from "../../data/petTypes";
import { getAllPets, createPet, updatePet, deletePet } from "../../services/petService";
import { getApiError } from "../../services/apiHelper";

const emptyForm = {
  name: "",
  type: "Dog",
  breed: "",
  age: "",
  gender: "Male",
  image: "",
  description: "",
  location: "",
  fee: "",
  status: "Available",
  stock: "",
  vaccinated: true,
};

const ManagePets = () => {
  const [petList, setPetList] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPets = async () => {
    try {
      setPetList(await getAllPets());
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  useEffect(() => {
    loadPets();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
    setErrors({ ...errors, [name]: "" });
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setErrors({});
    setEditId(null);
    setShowForm(false);
  };

  const toggleForm = () => {
    if (showForm) {
      resetForm();
    } else {
      resetForm();
      setShowForm(true);
    }
  };

  // Backend ko wahi data bhejte hain jo PetRequest maangta hai
  const toPayload = () => ({
    name: formData.name,
    type: formData.type,
    breed: formData.breed,
    age: formData.age,
    gender: formData.gender,
    image: formData.image,
    description: formData.description,
    location: formData.location,
    fee: formData.fee === "" ? null : Number(formData.fee),
    stock: formData.stock === "" ? null : Number(formData.stock),
    status: formData.status,
    vaccinated: formData.vaccinated,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setPageError("");

    try {
      if (editId) {
        await updatePet(editId, toPayload());
      } else {
        await createPet(toPayload());
      }

      await loadPets();
      resetForm();
    } catch (error) {
      const { fieldErrors, message } = getApiError(error);
      setErrors(fieldErrors);
      if (message) {
        setPageError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (pet) => {
    setFormData({
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      age: pet.age,
      gender: pet.gender,
      image: pet.image,
      description: pet.description,
      location: pet.location,
      fee: pet.fee,
      status: pet.status,
      stock: pet.stock,
      vaccinated: pet.vaccinated,
    });
    setErrors({});
    setEditId(pet.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (pet) => {
    if (!window.confirm(`Delete ${pet.name} (ID ${pet.id})?`)) {
      return;
    }

    try {
      await deletePet(pet.id);

      if (editId === pet.id) {
        resetForm();
      }

      await loadPets();
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  return (
    <div className="manage-page">
      <div className="manage-header">
        <h1>Manage Pets</h1>
        <button className="btn-primary" onClick={toggleForm}>
          {showForm ? "Cancel" : "+ Add New Pet"}
        </button>
      </div>

      {pageError && <p className="error-text">{pageError}</p>}

      {showForm && (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <input type="text" name="name" placeholder="Pet Name" value={formData.name} onChange={handleChange} />
          {errors.name && <p className="error-text">{errors.name}</p>}

          <select name="type" value={formData.type} onChange={handleChange}>
            {petTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          {errors.type && <p className="error-text">{errors.type}</p>}

          <input type="text" name="breed" placeholder="Breed" value={formData.breed} onChange={handleChange} />
          {errors.breed && <p className="error-text">{errors.breed}</p>}

          <input type="text" name="age" placeholder="Age (e.g. 2 years)" value={formData.age} onChange={handleChange} />
          {errors.age && <p className="error-text">{errors.age}</p>}

          <select name="gender" value={formData.gender} onChange={handleChange}>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          {errors.gender && <p className="error-text">{errors.gender}</p>}

          <input type="text" name="image" placeholder="Image URL" value={formData.image} onChange={handleChange} />
          {errors.image && <p className="error-text">{errors.image}</p>}

          <textarea name="description" placeholder="Description" value={formData.description} onChange={handleChange} />
          {errors.description && <p className="error-text">{errors.description}</p>}

          <input type="text" name="location" placeholder="Shelter Location" value={formData.location} onChange={handleChange} />
          {errors.location && <p className="error-text">{errors.location}</p>}

          <input type="number" name="fee" placeholder="Adoption Fee" value={formData.fee} onChange={handleChange} />
          {errors.fee && <p className="error-text">{errors.fee}</p>}

          <label className="field-label">Pet Quantity (Available Stock, max 10)</label>
          <input
            type="number"
            name="stock"
            placeholder="e.g. 5"
            value={formData.stock}
            onChange={handleChange}
          />
          {errors.stock && <p className="error-text">{errors.stock}</p>}

          <select name="status" value={formData.status} onChange={handleChange}>
            <option value="Available">Available</option>
            <option value="Adopted">Adopted</option>
          </select>
          {errors.status && <p className="error-text">{errors.status}</p>}

          <label className="terms-check">
            <input
              type="checkbox"
              name="vaccinated"
              checked={formData.vaccinated}
              onChange={handleChange}
            />
            <span>Vaccinated</span>
          </label>
          {errors.vaccinated && <p className="error-text">{errors.vaccinated}</p>}

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : editId ? "Update Pet" : "Add Pet"}
          </button>
        </form>
      )}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>ID</th>
            <th>Name</th>
            <th>Type</th>
            <th>Breed</th>
            <th>Fee</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {petList.map((pet) => (
            <tr key={pet.id}>
              <td><img src={pet.image} alt={pet.name} className="table-img" /></td>
              <td><strong>{pet.id}</strong></td>
              <td>{pet.name}</td>
              <td>{pet.type}</td>
              <td>{pet.breed}</td>
              <td>₹{pet.fee}</td>
              <td>{pet.stock}</td>
              <td>{pet.status}</td>
              <td>
                <button onClick={() => handleEdit(pet)} className="btn-secondary">Edit</button>
                <button onClick={() => handleDelete(pet)} className="btn-remove">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ManagePets;