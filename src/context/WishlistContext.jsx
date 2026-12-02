import { createContext, useState, useContext, useEffect, useRef } from "react";
import { getAllPets } from "../services/petService";
import { getAllProducts } from "../services/productService";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState(() => {
    const saved = JSON.parse(localStorage.getItem("wishlist") || "[]");
    return saved.filter((item) => item.itemType);
  });

  // Wishlist ki latest copy (async kaam me purani state se bachne ke liye)
  const wishlistRef = useRef(wishlist);

  useEffect(() => {
    wishlistRef.current = wishlist;
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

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