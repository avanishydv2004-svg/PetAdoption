import { createContext, useState, useContext, useEffect, useRef } from "react";
import { getAllPets } from "../services/petService";
import { getAllProducts } from "../services/productService";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    const saved = JSON.parse(localStorage.getItem("cart") || "[]");
    // Bahut purane format wale items hata do
    return saved.filter((item) => item.itemType && item.quantity);
  });

  // Cart ki latest copy (async kaam me purani state se bachne ke liye)
  const cartRef = useRef(cart);

  useEffect(() => {
    cartRef.current = cart;
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (item, itemType = "pet") => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === item.id && p.itemType === itemType);
      if (existing) {
        return prev.map((p) =>
          p.id === item.id && p.itemType === itemType && p.quantity < p.stock
            ? { ...p, quantity: p.quantity + 1 }
            : p
        );
      }
      return [...prev, { ...item, quantity: 1, itemType }];
    });
  };

  const removeFromCart = (id, itemType = "pet") => {
    setCart((prev) => prev.filter((p) => !(p.id === id && p.itemType === itemType)));
  };

  const increaseQty = (id, itemType = "pet") => {
    setCart((prev) =>
      prev.map((p) =>
        p.id === id && p.itemType === itemType && p.quantity < p.stock
          ? { ...p, quantity: p.quantity + 1 }
          : p
      )
    );
  };

  const decreaseQty = (id, itemType = "pet") => {
    setCart((prev) =>
      prev.map((p) =>
        p.id === id && p.itemType === itemType && p.quantity > 1
          ? { ...p, quantity: p.quantity - 1 }
          : p
      )
    );
  };

  const clearCart = () => setCart([]);

  const clearCartByType = (itemType) => {
    setCart((prev) => prev.filter((p) => p.itemType !== itemType));
  };

  // Cart ke items ko backend se taaza karta hai (price, stock, naam, photo).
  // Wapas batata hai ki kya badla, taaki user ko dikhaya ja sake.
  const syncCart = async () => {
    const current = cartRef.current;

    if (current.length === 0) {
      return [];
    }

    const [pets, products] = await Promise.all([getAllPets(), getAllProducts()]);

    const notices = [];
    const updated = [];

    current.forEach((item) => {
      const list = item.itemType === "pet" ? pets : products;
      const latest = list.find((entry) => entry.id === item.id);

      if (!latest || latest.status !== "Available" || latest.stock < 1) {
        notices.push(`${item.name} is no longer available and was removed from your cart.`);
        return;
      }

      if (latest.fee !== item.fee) {
        notices.push(`Price of ${item.name} changed from ₹${item.fee} to ₹${latest.fee}.`);
      }

      let quantity = item.quantity;

      if (quantity > latest.stock) {
        quantity = latest.stock;
        notices.push(`Only ${latest.stock} ${item.name} available now. Quantity updated.`);
      }

      updated.push({ ...latest, itemType: item.itemType, quantity });
    });

    setCart(updated);
    return notices;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        increaseQty,
        decreaseQty,
        clearCart,
        clearCartByType,
        syncCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);