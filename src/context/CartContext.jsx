import { createContext, useState, useContext, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { getAllPets } from "../services/petService";
import { getAllProducts } from "../services/productService";

const CartContext = createContext();

// Abhi kaun login hai? Login hai to uska id, nahi to "guest"
const getUserKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    return user && user.id ? String(user.id) : "guest";
  } catch {
    return "guest";
  }
};

// Us user ka cart localStorage se padho (cart_2, cart_4, cart_guest ...)
const loadCart = (userKey) => {
  try {
    const saved = JSON.parse(localStorage.getItem(`cart_${userKey}`) || "[]");
    // Bahut purane format wale items hata do
    return saved.filter((item) => item.itemType && item.quantity);
  } catch {
    return [];
  }
};

// Guest ka cart login ke baad user ke cart me jod do (quantity stock se zyada na ho)
const mergeCarts = (userCart, guestCart) => {
  const merged = [...userCart];

  guestCart.forEach((guestItem) => {
    const index = merged.findIndex(
      (m) => m.id === guestItem.id && m.itemType === guestItem.itemType
    );

    if (index === -1) {
      merged.push(guestItem);
    } else {
      const total = merged[index].quantity + guestItem.quantity;
      merged[index] = { ...merged[index], quantity: Math.min(total, merged[index].stock) };
    }
  });

  return merged;
};

export const CartProvider = ({ children }) => {
  // Purani shared key "cart" ab use nahi hoti, saaf kar do
  localStorage.removeItem("cart");

  // Abhi kis user ka cart khula hai (ref me rakha taaki async kaam me purana na ho)
  const userKeyRef = useRef(getUserKey());
  const [cart, setCart] = useState(() => loadCart(userKeyRef.current));

  // Cart ki latest copy (async kaam me purani state se bachne ke liye)
  const cartRef = useRef(cart);
  const location = useLocation();

  // Cart badle to usi user ki key me save karo
  useEffect(() => {
    cartRef.current = cart;
    localStorage.setItem(`cart_${userKeyRef.current}`, JSON.stringify(cart));
  }, [cart]);

  // User badla (login / logout) to uska apna cart kholo
  const switchUserIfNeeded = () => {
    const newKey = getUserKey();
    const oldKey = userKeyRef.current;

    if (newKey === oldKey) return;

    let next = loadCart(newKey);

    if (oldKey === "guest") {
      next = mergeCarts(next, cartRef.current);
      localStorage.removeItem("cart_guest");
    }

    userKeyRef.current = newKey;
    setCart(next);
  };

  // Har page badalne par check (login/logout ke baad navigate hota hi hai)
  useEffect(() => {
    switchUserIfNeeded();
  }, [location.pathname]);

  // Dusre tab me login/logout ho to bhi pata chal jaye
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "currentUser") switchUserIfNeeded();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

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