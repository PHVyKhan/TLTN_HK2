import { createContext, useContext, useEffect, useState } from "react";
import axiosClient from "../utils/axiosClient";
import type { CartItem } from "../types/cart";
import { useAuth } from "./AuthContext";

interface CartContextType {
  cartCount: number;
  items: CartItem[];
  loadCart: () => Promise<void>;
  addToCart: (data: any, brandId?: number, categoryId?: number) => Promise<void>;
  updateQuantity: (variantId: number, quantity: number) => Promise<void>;
  removeItem: (variantId: number) => Promise<void>;
}

const CartContext = createContext<CartContextType | null>(null);

export const CartProvider = ({ children }: any) => {
  const { isLoggedIn } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const loadCart = async () => {
    try {
      const res = await axiosClient.get("/cart");
      const data = Array.isArray(res.data) ? res.data : [];
      setItems(data);
      setCartCount(data.length);
    } catch {
      setItems([]);
      setCartCount(0);
    }
  };

  const addToCart = async (data: any, brandId?: number, categoryId?: number) => {
    await axiosClient.post("/cart/add", {
      ...data,
      brandId,
      categoryId,
      quantity: 1,
    });
    await loadCart();
  };

  const updateQuantity = async (variantId: number, quantity: number) => {
    if (quantity <= 0) return;

    await axiosClient.put(`/cart/update?variantId=${variantId}&quantity=${quantity}`);
    await loadCart();
  };

  const removeItem = async (variantId: number) => {
    await axiosClient.delete(`/cart/remove/${variantId}`);
    await loadCart();
  };

  useEffect(() => {
    const handleLogin = () => {
      loadCart();
    };

    const handleLogout = () => {
      setItems([]);
      setCartCount(0);
    };

    if (isLoggedIn) {
      loadCart();
    } else {
      setItems([]);
      setCartCount(0);
    }

    window.addEventListener("auth-login", handleLogin);
    window.addEventListener("auth-logout", handleLogout);

    return () => {
      window.removeEventListener("auth-login", handleLogin);
      window.removeEventListener("auth-logout", handleLogout);
    };
  }, [isLoggedIn]);

  return (
    <CartContext.Provider
      value={{
        cartCount,
        items,
        loadCart,
        addToCart,
        updateQuantity,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
};