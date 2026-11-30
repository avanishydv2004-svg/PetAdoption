import { useState, useEffect } from "react";
import pets from "../data/pets";
import products from "../data/products";

const getPaymentInfo = (order) => {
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
  if (order.paymentMode === "online") return "Online Payment (UPI)";
  return order.orderType === "pet" ? "Pay at Adoption Center" : "Cash on Delivery";
};

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [typeFilter, setTypeFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));
    const myKey = currentUser?.email || currentUser?.username;

    const adminPets = JSON.parse(localStorage.getItem("adminPets"));
    const petList = [...(adminPets && adminPets.length ? adminPets : []), ...pets];

    const adminProducts = JSON.parse(localStorage.getItem("adminProducts"));
    const productList = [
      ...(adminProducts && adminProducts.length ? adminProducts : []),
      ...products,
    ];

    const adoptionRequests = JSON.parse(localStorage.getItem("adoptionRequests") || "[]");
    const productRequests = JSON.parse(localStorage.getItem("productRequests") || "[]");

    // Price dhundho: saved price -> ID se match -> naam se match
    const resolveUnitPrice = (request, list, idKey, nameKey) => {
      if (typeof request.unitPrice === "number") return request.unitPrice;
      const found =
        list.find((item) => item.id === request[idKey]) ||
        list.find((item) => item.name === request[nameKey]);
      return found ? found.fee : null;
    };

    // Jo purane records me price nahi thi, unme ab save kar do (hamesha ke liye lock)
    const lockPrices = (requestList, list, idKey, nameKey, storageKey) => {
      let changed = false;
      const fixed = requestList.map((r) => {
        if (typeof r.unitPrice === "number") return r;
        const price = resolveUnitPrice(r, list, idKey, nameKey);
        if (price === null) return r;
        changed = true;
        return { ...r, unitPrice: price };
      });
      if (changed) localStorage.setItem(storageKey, JSON.stringify(fixed));
      return fixed;
    };

    const fixedAdoption = lockPrices(adoptionRequests, petList, "petId", "petName", "adoptionRequests");
    const fixedProducts = lockPrices(productRequests, productList, "productId", "productName", "productRequests");

    const petOrders = fixedAdoption
      .filter((r) => r.userEmail === myKey)
      .map((r) => {
        const quantity = r.quantity || 1;
        const unitPrice = typeof r.unitPrice === "number" ? r.unitPrice : 0;
        return {
          orderType: "pet",
          requestId: r.id,
          date: formatDate(r.id),
          itemId: r.petId,
          name: r.petName,
          image: r.petImage,
          quantity,
          unitPrice,
          amount: unitPrice * quantity,
          paymentStatus: r.paymentStatus,
          paymentMode: r.paymentMode,
          upiId: r.upiId,
          status: r.status,
          raw: r,
        };
      });

    const productOrders = fixedProducts
      .filter((r) => r.userEmail === myKey)
      .map((r) => {
        const quantity = r.quantity || 1;
        const unitPrice = typeof r.unitPrice === "number" ? r.unitPrice : 0;
        return {
          orderType: "product",
          requestId: r.id,
          date: formatDate(r.id),
          itemId: r.productId,
          name: r.productName,
          image: r.productImage,
          quantity,
          unitPrice,
          amount: unitPrice * quantity,
          paymentStatus: r.paymentStatus,
          paymentMode: r.paymentMode,
          upiId: r.upiId,
          status: r.status,
          raw: r,
        };
      });

    const all = [...petOrders, ...productOrders].sort((a, b) => b.requestId - a.requestId);
    setOrders(all);
  }, []);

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
${order.paymentMode === "online" ? `UPI ID: ${order.upiId}` : ""}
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

      <p className="hint-text">
        Total Records: {orders.length} | Paid: {paidCount} | Not Paid: {notPaidCount}
      </p>

      {orders.length === 0 ? (
        <p>You haven't adopted or ordered anything yet.</p>
      ) : filteredOrders.length === 0 ? (
        <p>No records match your filters.</p>
      ) : (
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
              return (
                <tr key={`${order.orderType}-${order.requestId}`}>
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
                  <td className={isGoodStatus(order.status) ? "status-approved" : "status-pending"}>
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
                <p><strong>UPI ID:</strong> {selectedOrder.upiId}</p>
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
//frontend end
export default OrderHistory;