import { useState, useEffect } from "react";
import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../services/productService";
import { getApiError } from "../../services/apiHelper";

const emptyForm = {
  name: "",
  category: "Food",
  brand: "",
  fee: "",
  image: "",
  description: "",
  stock: "",
  status: "Available",
};

const ManageProducts = () => {
  const [productList, setProductList] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    try {
      setProductList(await getAllProducts());
      setPageError("");
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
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

  // Backend ko wahi data bhejte hain jo ProductRequest maangta hai
  const toPayload = () => ({
    name: formData.name,
    category: formData.category,
    brand: formData.brand,
    fee: formData.fee === "" ? null : Number(formData.fee),
    image: formData.image,
    description: formData.description,
    stock: formData.stock === "" ? null : Number(formData.stock),
    status: formData.status,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setPageError("");

    try {
      if (editId) {
        await updateProduct(editId, toPayload());
      } else {
        await createProduct(toPayload());
      }

      await loadProducts();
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

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      category: product.category,
      brand: product.brand,
      fee: product.fee,
      image: product.image,
      description: product.description,
      stock: product.stock,
      status: product.status,
    });
    setErrors({});
    setEditId(product.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete ${product.name} (ID ${product.id})?`)) {
      return;
    }

    try {
      await deleteProduct(product.id);

      if (editId === product.id) {
        resetForm();
      }

      await loadProducts();
    } catch (error) {
      setPageError(getApiError(error).message);
    }
  };

  return (
    <div className="manage-page">
      <div className="manage-header">
        <h1>Manage Products</h1>
        <button className="btn-primary" onClick={toggleForm}>
          {showForm ? "Cancel" : "+ Add New Product"}
        </button>
      </div>

      {pageError && <p className="error-text">{pageError}</p>}

      {showForm && (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <input type="text" name="name" placeholder="Product Name" value={formData.name} onChange={handleChange} />
          {errors.name && <p className="error-text">{errors.name}</p>}

          <select name="category" value={formData.category} onChange={handleChange}>
            <option value="Food">Food</option>
            <option value="Toy">Toy</option>
            <option value="Accessory">Accessory</option>
            <option value="Grooming">Grooming</option>
            <option value="Housing">Housing</option>
          </select>
          {errors.category && <p className="error-text">{errors.category}</p>}

          <input type="text" name="brand" placeholder="Brand" value={formData.brand} onChange={handleChange} />
          {errors.brand && <p className="error-text">{errors.brand}</p>}

          <input type="text" name="image" placeholder="Image URL" value={formData.image} onChange={handleChange} />
          {errors.image && <p className="error-text">{errors.image}</p>}

          <textarea name="description" placeholder="Description" value={formData.description} onChange={handleChange} />
          {errors.description && <p className="error-text">{errors.description}</p>}

          <input type="number" name="fee" placeholder="Price" value={formData.fee} onChange={handleChange} />
          {errors.fee && <p className="error-text">{errors.fee}</p>}

          <label className="field-label">Stock Quantity</label>
          <input
            type="number"
            name="stock"
            placeholder="e.g. 10"
            value={formData.stock}
            onChange={handleChange}
          />
          {errors.stock && <p className="error-text">{errors.stock}</p>}

          <select name="status" value={formData.status} onChange={handleChange}>
            <option value="Available">Available</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
          {errors.status && <p className="error-text">{errors.status}</p>}

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : editId ? "Update Product" : "Add Product"}
          </button>
        </form>
      )}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>ID</th>
            <th>Name</th>
            <th>Category</th>
            <th>Brand</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {productList.map((product) => (
            <tr key={product.id}>
              <td><img src={product.image} alt={product.name} className="table-img" /></td>
              <td><strong>{product.id}</strong></td>
              <td>{product.name}</td>
              <td>{product.category}</td>
              <td>{product.brand}</td>
              <td>₹{product.fee}</td>
              <td>{product.stock}</td>
              <td>{product.status}</td>
              <td>
                <button onClick={() => handleEdit(product)} className="btn-secondary">Edit</button>
                <button onClick={() => handleDelete(product)} className="btn-remove">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ManageProducts;