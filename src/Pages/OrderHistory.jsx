import { useState, useEffect } from "react";
import { getUserAdoptions, cancelAdoption } from "../services/adoptionService";
import { getUserProductRequests, cancelProductRequest } from "../services/productRequestService";
import { getApiError } from "../services/apiHelper";

const getPaymentInfo = (order) => {
  if (order.status === "Cancelled") {
    return { label: "CANCELLED", color: "var(--accent-red)", isPaid: false };
  }
  if (order.paymentStatus === "Paid") {
    return { label: "PAID", color: "var(--accent-green)", isPaid: true };
  }
  if (order.paymentStatus === "Reserved") {
    return { label: "RESERVED - PAY AT CENTER", color: "var(--accent-yellow)", isPaid: false };
  }
  if (order.paymentStatus === "Cash on Delivery") {
    return { label: "CASH ON DELIVERY", color: "var(--accent-yellow)", isPaid: false };
  }
  return { label: "PAYMENT INCOMPLETE", color: "var(--accent-red)", isPaid: false };
};

const getPaymentModeLabel = (order) => {
  if (!order.paymentMode) return "Not selected yet";
  if (order.paymentMode === "online") return "Online Payment (Razorpay)";
  return order.orderType === "pet" ? "Pay at Adoption Center" : "Cash on Delivery";
};

// Cancel tab tak ho sakta hai jab tak adoption/delivery nahi hui aur online paisa nahi gaya
const canCancel = (order) =>
  order.status !== "Cancelled" &&
  order.status !== "Adopted" &&
  order.status !== "Delivered" &&
  order.paymentStatus !== "Paid";

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// Backend ki adoption request ko table ke row me badalta hai
const toPetOrder = (r) => {
  const quantity = r.quantity || 1;

  return {
    orderType: "pet",
    requestId: r.id,
    createdAt: r.createdAt,
    date: formatDate(r.createdAt),
    itemId: r.petId,
    name: r.petName,
    image: r.petImage,
    quantity,
    unitPrice: r.unitPrice,
    amount: r.unitPrice * quantity,
    paymentStatus: r.paymentStatus,
    paymentMode: r.paymentMode,
    upiId: r.upiId,
    status: r.status,
    raw: r,
  };
};

// Backend ki product request ko table ke row me badalta hai
const toProductOrder = (r) => {
  const quantity = r.quantity || 1;

  return {
    orderType: "product",
    requestId: r.id,
    createdAt: r.createdAt,
    date: formatDate(r.createdAt),
    itemId: r.productId,
    name: r.productName,
    image: r.productImage,
    quantity,
    unitPrice: r.unitPrice,
    amount: r.unitPrice * quantity,
    paymentStatus: r.paymentStatus,
    paymentMode: r.paymentMode,
    upiId: r.upiId,
    status: r.status,
    raw: r,
  };
};

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [typeFilter, setTypeFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancellingKey, setCancellingKey] = useState("");

  useEffect(() => {
    const loadOrders = async () => {
      const user = JSON.parse(localStorage.getItem("currentUser"));

      if (!user || !user.id) {
        setError("Please logout and login again.");
        setLoading(false);
        return;
      }

      try {
        const [adoptions, productOrders] = await Promise.all([
          getUserAdoptions(user.id),
          getUserProductRequests(user.id),
        ]);

        const all = [...adoptions.map(toPetOrder), ...productOrders.map(toProductOrder)].sort(
          (a, b) => b.createdAt - a.createdAt
        );

        setOrders(all);
      } catch (err) {
        setError(getApiError(err).message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  // "Cancel" button: admin ko bhi request "Cancelled" dikhegi
  const handleCancel = async (order) => {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    const isPet = order.orderType === "pet";

    if (!user || !user.id) {
      setCancelError("Please logout and login again.");
      return;
    }

    const question = `Cancel this ${isPet ? "adoption" : "order"} of ${order.name}?`;

    if (!window.confirm(question)) {
      return;
    }

    const key = `${order.orderType}-${order.requestId}`;
    setCancellingKey(key);
    setCancelError("");

    try {
      const updatedRequest = isPet
        ? await cancelAdoption(order.requestId, user.id)
        : await cancelProductRequest(order.requestId, user.id);

      const updatedOrder = isPet ? toPetOrder(updatedRequest) : toProductOrder(updatedRequest);

      setOrders((prev) =>
        prev.map((o) =>
          o.orderType === order.orderType && o.requestId === order.requestId ? updatedOrder : o
        )
      );
    } catch (err) {
      setCancelError(getApiError(err).message);
    } finally {
      setCancellingKey("");
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesType = typeFilter === "All" || order.orderType === typeFilter;
    const isPaid = getPaymentInfo(order).isPaid;
    const matchesPayment =
      paymentFilter === "All" ||
      (paymentFilter === "Paid" && isPaid) ||
      (paymentFilter === "Not Paid" && !isPaid);
    return matchesType && matchesPayment;
  });

  const paidCount = orders.filter((o) => getPaymentInfo(o).isPaid).length;
  const notPaidCount = orders.length - paidCount;

  const handleDownload = (order) => {
    const isPet = order.orderType === "pet";
    const info = getPaymentInfo(order);
    const r = order.raw;

    const content = `
PETADOPT - ${isPet ? "ADOPTION" : "PRODUCT ORDER"} RECEIPT
--------------------------------
Request ID: ${order.requestId}
Date: ${order.date}

${isPet ? "Applicant" : "Customer"}: ${r.fullName || "N/A"}
Email: ${r.email || "N/A"}
Mobile: ${r.mobile || "N/A"}
${isPet ? "Residential Address" : "Delivery Address"}: ${r.address || "N/A"}

${isPet ? "Pet" : "Product"}: ${order.name} (ID: ${order.itemId})
Quantity: ${order.quantity}
Price per item: ${order.unitPrice > 0 ? "Rs. " + order.unitPrice : "N/A"}
Total Amount: ${order.amount > 0 ? "Rs. " + order.amount : "N/A"}

Payment Mode: ${getPaymentModeLabel(order)}
${order.paymentMode === "online" ? `Payment ID: ${order.upiId}` : ""}
Payment Status: ${info.label}
Order Status: ${order.status}
${
  isPet
    ? `
Pickup Location: PetAdopt Main Center, Plot No. 42, Green Park Road, Near City Mall, Mumbai - 400001
Shelter Contact: +91 98765 43210
Visiting Hours: 10:00 AM to 06:00 PM (Mon - Sat)`
    : ""
}
    `;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${isPet ? "adoption" : "order"}-receipt-${order.requestId}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isGoodStatus = (status) =>
    status === "Adopted" || status === "Approved" || status === "Delivered";

  return (
    <div className="manage-page">
      <h1>My Orders & Adoption History</h1>

      <div className="filters">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All (Pets & Products)</option>
          <option value="pet">Pets Only</option>
          <option value="product">Products Only</option>
        </select>

        <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
          <option value="All">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Not Paid">Not Paid</option>
        </select>
      </div>

      {!loading && !error && (
        <p className="hint-text">
          Total Records: {orders.length} | Paid: {paidCount} | Not Paid: {notPaidCount}
        </p>
      )}

      {cancelError && <p className="error-text">{cancelError}</p>}

      {loading && <p className="not-found">Loading your orders...</p>}
      {!loading && error && <p className="not-found">{error}</p>}
      {!loading && !error && orders.length === 0 && (
        <p>You haven't adopted or ordered anything yet.</p>
      )}
      {!loading && !error && orders.length > 0 && filteredOrders.length === 0 && (
        <p>No records match your filters.</p>
      )}

      {!loading && !error && filteredOrders.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Item</th>
              <th>Item ID</th>
              <th>Qty</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Order Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => {
              const info = getPaymentInfo(order);
              const key = `${order.orderType}-${order.requestId}`;
              const isCancelled = order.status === "Cancelled";

              return (
                <tr key={key}>
                  <td>{order.date}</td>
                  <td>{order.orderType === "pet" ? "🐾 Pet" : "🛒 Product"}</td>
                  <td>
                    <img src={order.image} alt={order.name} className="table-img" /> {order.name}
                  </td>
                  <td><strong>{order.itemId}</strong></td>
                  <td>{order.quantity}</td>
                  <td>{order.amount > 0 ? `₹${order.amount}` : "N/A"}</td>
                  <td>
                    <span className="status-badge" style={{ backgroundColor: info.color }}>
                      {info.label}
                    </span>
                  </td>
                  <td
                    className={isGoodStatus(order.status) ? "status-approved" : "status-pending"}
                    style={isCancelled ? { color: "var(--accent-red)", fontWeight: "bold" } : undefined}
                  >
                    {order.status}
                  </td>
                  <td className="action-cell">
                    <button onClick={() => setSelectedOrder(order)} className="btn-view-details">
                      View Details
                    </button>
                    <button
                      onClick={() => handleDownload(order)}
                      className="btn-view-details"
                      style={{ backgroundColor: "var(--accent-green)" }}
                    >
                      ⬇️ Receipt
                    </button>
                    {canCancel(order) && (
                      <button
                        onClick={() => handleCancel(order)}
                        disabled={cancellingKey === key}
                        className="btn-view-details"
                        style={{ backgroundColor: "var(--accent-red)" }}
                        title="Cancel before adoption / delivery"
                      >
                        {cancellingKey === key ? "Cancelling..." : "✖ Cancel"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedOrder(null)}>✕</button>

            <h2 className="confirmation-title">
              {selectedOrder.orderType === "pet" ? "🐾 Adoption Details" : "🛒 Order Details"}
            </h2>

            <div className="confirmation-section">
              <h3 className="section-title">📋 Record Info</h3>
              <p><strong>Request ID:</strong> {selectedOrder.requestId}</p>
              <p><strong>Date:</strong> {selectedOrder.date}</p>
              <p><strong>Order Status:</strong> {selectedOrder.status}</p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">👤 Your Information</h3>
              <p><strong>Full Name:</strong> {selectedOrder.raw.fullName || "N/A"}</p>
              <p><strong>Email:</strong> {selectedOrder.raw.email || "N/A"}</p>
              <p><strong>Mobile Number:</strong> {selectedOrder.raw.mobile || "N/A"}</p>
              <p>
                <strong>{selectedOrder.orderType === "pet" ? "Residential Address" : "Delivery Address"}:</strong>{" "}
                {selectedOrder.raw.address || "N/A"}
              </p>
            </div>

            <div className="confirmation-section">
              <h3 className="section-title">
                {selectedOrder.orderType === "pet" ? "🐾 Pet Information" : "🛒 Product Information"}
              </h3>
              <div className="pet-info-item">
                <img src={selectedOrder.image} alt={selectedOrder.name} />
                <div className="pet-info-details">
                  <strong>{selectedOrder.name}</strong>
                  <p>
                    {selectedOrder.orderType === "pet" ? "Pet ID" : "Product ID"}: {selectedOrder.itemId}
                  </p>
                  <p>Quantity: {selectedOrder.quantity}</p>
                  <p>Price per item (at purchase): {selectedOrder.unitPrice > 0 ? `₹${selectedOrder.unitPrice}` : "N/A"}</p>
                </div>
                <span className="pet-info-fee">
                  {selectedOrder.amount > 0 ? `₹${selectedOrder.amount}` : "N/A"}
                </span>
              </div>
            </div>

            <div className="payment-status-box">
              <h3 className="section-title">💳 Payment Details</h3>
              <p><strong>Payment Mode:</strong> {getPaymentModeLabel(selectedOrder)}</p>
              {selectedOrder.paymentMode === "online" && (
                <p><strong>Payment ID:</strong> {selectedOrder.upiId}</p>
              )}
              <p>
                <strong>Payment Status:</strong>{" "}
                <span
                  className="status-badge"
                  style={{ backgroundColor: getPaymentInfo(selectedOrder).color }}
                >
                  {getPaymentInfo(selectedOrder).label}
                </span>
              </p>
            </div>

            <button className="btn-primary" onClick={() => handleDownload(selectedOrder)}>
              ⬇️ Download Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderHistory;