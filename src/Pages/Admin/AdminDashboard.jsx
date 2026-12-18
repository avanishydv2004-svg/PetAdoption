import { useEffect, useRef, useState } from "react";
import { getDashboardStats } from "../../services/dashboardService";
import { getAllPets } from "../../services/petService";
import { getAllProducts } from "../../services/productService";
import { getAllAdoptions } from "../../services/adoptionService";
import { getAllProductRequests } from "../../services/productRequestService";
import { getAllSurrenderRequests } from "../../services/surrenderService";
import { getAllVaccinationRequests } from "../../services/vaccinationService";
import { getApiError } from "../../services/apiHelper";

// Pending = na kaam hua (done) aur na cancel hua
const isPending = (request, doneStatus) =>
  request.status !== doneStatus && request.status !== "Cancelled";

// Har box par click karne par kya list khulegi aur kaise dikhegi
const VIEWS = {
  pets: {
    title: "🐾 All Pets",
    kind: "pet",
    load: () => getAllPets(),
  },
  requests: {
    title: "📋 All Adoption Requests",
    kind: "adoption",
    load: () => getAllAdoptions(),
  },
  pending: {
    title: "⏳ Pending Adoption Requests",
    kind: "adoption",
    load: async () => (await getAllAdoptions()).filter((r) => isPending(r, "Adopted")),
  },
  products: {
    title: "🛒 All Products",
    kind: "product",
    load: () => getAllProducts(),
  },
  productRequests: {
    title: "📋 All Product Requests",
    kind: "productRequest",
    load: () => getAllProductRequests(),
  },
  pendingProductRequests: {
    title: "⏳ Pending Product Requests",
    kind: "productRequest",
    load: async () => (await getAllProductRequests()).filter((r) => isPending(r, "Delivered")),
  },
  surrenders: {
    title: "🐕 All Surrender Requests",
    kind: "surrender",
    load: () => getAllSurrenderRequests(),
  },
  pendingSurrenders: {
    title: "⏳ Pending Surrender Requests",
    kind: "surrender",
    load: async () => (await getAllSurrenderRequests()).filter((r) => isPending(r, "Reviewed")),
  },
  vaccinations: {
    title: "💉 All Vaccination Requests",
    kind: "vaccination",
    load: () => getAllVaccinationRequests(),
  },
  pendingVaccinations: {
    title: "⏳ Pending Vaccination Requests",
    kind: "vaccination",
    load: async () => (await getAllVaccinationRequests()).filter((r) => isPending(r, "Completed")),
  },
};

const renderTable = (kind, rows) => {
  if (kind === "pet") {
    return (
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th><th>Image</th><th>Name</th><th>Type</th><th>Stock</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((pet) => (
            <tr key={pet.id}>
              <td>{pet.id}</td>
              <td><img src={pet.image} alt={pet.name} className="table-img" /></td>
              <td>{pet.name}</td>
              <td>{pet.type}</td>
              <td>{pet.stock}</td>
              <td>{pet.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "product") {
    return (
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th><th>Image</th><th>Name</th><th>Category</th><th>Stock</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((product) => (
            <tr key={product.id}>
              <td>{product.id}</td>
              <td><img src={product.image} alt={product.name} className="table-img" /></td>
              <td>{product.name}</td>
              <td>{product.category}</td>
              <td>{product.stock}</td>
              <td>{product.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "adoption") {
    return (
      <table className="admin-table">
        <thead>
          <tr>
            <th>Request ID</th><th>Pet ID</th><th>Pet</th><th>Applicant</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((req) => (
            <tr key={req.id}>
              <td>{req.id}</td>
              <td>{req.petId}</td>
              <td>{req.petName}</td>
              <td>{req.fullName}</td>
              <td>{req.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "productRequest") {
    return (
      <table className="admin-table">
        <thead>
          <tr>
            <th>Request ID</th><th>Product ID</th><th>Product</th><th>Customer</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((req) => (
            <tr key={req.id}>
              <td>{req.id}</td>
              <td>{req.productId}</td>
              <td>{req.productName}</td>
              <td>{req.fullName}</td>
              <td>{req.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "vaccination") {
    return (
      <table className="admin-table">
        <thead>
          <tr>
            <th>Request ID</th><th>Pet</th><th>Submitted By</th><th>Vaccine</th><th>Date</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((req) => (
            <tr key={req.id}>
              <td>{req.id}</td>
              <td>{req.petType}{req.petName ? ` (${req.petName})` : ""}</td>
              <td>{req.submittedBy}</td>
              <td>{req.vaccineType}</td>
              <td>{req.preferredDate}</td>
              <td>{req.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Request ID</th><th>Animal</th><th>Submitted By</th><th>Contact</th><th>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((req) => (
          <tr key={req.id}>
            <td>{req.id}</td>
            <td>{req.petType}{req.petName ? ` (${req.petName})` : ""}</td>
            <td>{req.submittedBy}</td>
            <td>{req.contactNumber}</td>
            <td>{req.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  const [activeView, setActiveView] = useState(null);
  const [modalData, setModalData] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  // Purani chalti request ka result naye click ko na bigade
  const latestRequest = useRef(0);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setStats(await getDashboardStats());
      } catch (error) {
        setStatsError(getApiError(error).message);
      }
    };

    loadStats();
  }, []);

  const openView = async (view) => {
    const requestNumber = ++latestRequest.current;

    setActiveView(view);
    setModalData([]);
    setModalError("");
    setModalLoading(true);

    try {
      const data = await VIEWS[view].load();

      if (requestNumber === latestRequest.current) {
        setModalData(data);
      }
    } catch (error) {
      if (requestNumber === latestRequest.current) {
        setModalError(getApiError(error).message);
      }
    } finally {
      if (requestNumber === latestRequest.current) {
        setModalLoading(false);
      }
    }
  };

  const closeModal = () => {
    latestRequest.current += 1;
    setActiveView(null);
  };

  const cards = [
    { view: "pets", label: "Total Pets", value: stats?.totalPets },
    { view: "requests", label: "Total Adoption Requests", value: stats?.totalAdoptionRequests },
    { view: "pending", label: "Pending Adoption Requests", value: stats?.pendingAdoptionRequests },
    { view: "products", label: "Total Products", value: stats?.totalProducts },
    { view: "productRequests", label: "Total Product Requests", value: stats?.totalProductRequests },
    { view: "pendingProductRequests", label: "Pending Product Requests", value: stats?.pendingProductRequests },
    { view: "surrenders", label: "Total Surrender Requests", value: stats?.totalSurrenderRequests },
    { view: "pendingSurrenders", label: "Pending Surrender Requests", value: stats?.pendingSurrenderRequests },
    { view: "vaccinations", label: "Total Vaccination Requests", value: stats?.totalVaccinationRequests },
    { view: "pendingVaccinations", label: "Pending Vaccination Requests", value: stats?.pendingVaccinationRequests },
  ];

  return (
    <div className="dashboard">
      <h1>Admin Dashboard</h1>

      {statsError && <p className="error-text">{statsError}</p>}

      <div className="stats-grid">
        {cards.map((card) => (
          <div
            className="stat-card stat-clickable"
            key={card.view}
            onClick={() => openView(card.view)}
          >
            <h3>{card.label}</h3>
            <p>{card.value ?? "-"}</p>
          </div>
        ))}
      </div>

      {activeView && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>✕</button>

            <h2 className="confirmation-title">{VIEWS[activeView].title}</h2>

            {modalLoading && <p>Loading...</p>}
            {!modalLoading && modalError && <p className="error-text">{modalError}</p>}
            {!modalLoading && !modalError && modalData.length === 0 && (
              <p>No records found.</p>
            )}
            {!modalLoading && !modalError && modalData.length > 0 &&
              renderTable(VIEWS[activeView].kind, modalData)}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;