import { createContext, useState, useContext, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { getAllPets } from "../services/petService";
import { getAllProducts } from "../services/productService";

const WishlistContext = createContext();

// Abhi kaun login hai? Login hai to uska id, nahi to "guest"
const getUserKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    return user && user.id ? String(user.id) : "guest";
  } catch {
    return "guest";
  }
};

// Us user ki wishlist localStorage se padho (wishlist_2, wishlist_4, wishlist_guest ...)
const loadWishlist = (userKey) => {
  try {
    const saved = JSON.parse(localStorage.getItem(`wishlist_${userKey}`) || "[]");
    return saved.filter((item) => item.itemType);
  } catch {
    return [];
  }
};

// Guest ki wishlist login ke baad user ki wishlist me jod do (duplicate nahi)
const mergeWishlists = (userList, guestList) => {
  const merged = [...userList];

  guestList.forEach((guestItem) => {
    const exists = merged.some(
      (m) => m.id === guestItem.id && m.itemType === guestItem.itemType
    );
    if (!exists) merged.push(guestItem);
  });

  return merged;
};

export const WishlistProvider = ({ children }) => {
  // Purani shared key "wishlist" ab use nahi hoti, saaf kar do
  localStorage.removeItem("wishlist");

  // Abhi kis user ki wishlist khuli hai
  const userKeyRef = useRef(getUserKey());
  const [wishlist, setWishlist] = useState(() => loadWishlist(userKeyRef.current));

  // Wishlist ki latest copy (async kaam me purani state se bachne ke liye)
  const wishlistRef = useRef(wishlist);
  const location = useLocation();

  // Wishlist badle to usi user ki key me save karo
  useEffect(() => {
    wishlistRef.current = wishlist;
    localStorage.setItem(`wishlist_${userKeyRef.current}`, JSON.stringify(wishlist));
  }, [wishlist]);

  // User badla (login / logout) to uski apni wishlist kholo
  const switchUserIfNeeded = () => {
    const newKey = getUserKey();
    const oldKey = userKeyRef.current;

    if (newKey === oldKey) return;

    let next = loadWishlist(newKey);

    if (oldKey === "guest") {
      next = mergeWishlists(next, wishlistRef.current);
      localStorage.removeItem("wishlist_guest");
    }

    userKeyRef.current = newKey;
    setWishlist(next);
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

  const isWishlisted = (id, itemType) =>
    wishlist.some((item) => item.id === id && item.itemType === itemType);

  const toggleWishlist = (item, itemType) => {
    setWishlist((prev) => {
      const exists = prev.some((w) => w.id === item.id && w.itemType === itemType);
      if (exists) {
        return prev.filter((w) => !(w.id === item.id && w.itemType === itemType));
      }
      return [...prev, { ...item, itemType }];
    });
  };

  const removeFromWishlist = (id, itemType) => {
    setWishlist((prev) => prev.filter((w) => !(w.id === id && w.itemType === itemType)));
  };

  // Wishlist ke items ko backend se taaza karta hai (price, stock, status).
  // Jo item database se delete ho gaya ho use hata deta hai aur batata hai.
  const syncWishlist = async () => {
    const current = wishlistRef.current;

    if (current.length === 0) {
      return [];
    }

    const [pets, products] = await Promise.all([getAllPets(), getAllProducts()]);

    const findLatest = (item) => {
      const list = item.itemType === "pet" ? pets : products;
      return list.find((entry) => entry.id === item.id);
    };

    const notices = [];

    current.forEach((item) => {
      if (!findLatest(item)) {
        notices.push(`${item.name} is no longer available and was removed from your wishlist.`);
      }
    });

    setWishlist((prev) =>
      prev
        .map((item) => {
          const latest = findLatest(item);
          return latest ? { ...latest, itemType: item.itemType } : null;
        })
        .filter(Boolean)
    );

    return notices;
  };

  return (
    <WishlistContext.Provider
      value={{ wishlist, isWishlisted, toggleWishlist, removeFromWishlist, syncWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);