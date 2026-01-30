import { useState, useEffect, useCallback } from "react";

interface RecentProduct {
  id: string;
  name: string;
  image_url: string | null;
  sale_price: number;
  original_price?: number | null;
  discount?: number | null;
  brand?: string | null;
  is_adult?: boolean | null;
  viewedAt: number;
}

const STORAGE_KEY = "recent_viewed_products";
const MAX_RECENT_PRODUCTS = 20;

export const useRecentProducts = () => {
  const [recentProducts, setRecentProducts] = useState<RecentProduct[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const products = JSON.parse(stored) as RecentProduct[];
        setRecentProducts(products);
      } catch (error) {
        console.error("Failed to parse recent products:", error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Add a product to recent viewed list
  const addRecentProduct = useCallback((product: {
    id: string;
    name: string;
    image_url: string | null;
    sale_price: number;
    original_price?: number | null;
    discount?: number | null;
    brand?: string | null;
    is_adult?: boolean | null;
  }) => {
    // Read current state from localStorage directly to avoid stale closure issues
    const stored = localStorage.getItem(STORAGE_KEY);
    let currentProducts: RecentProduct[] = [];
    
    if (stored) {
      try {
        currentProducts = JSON.parse(stored) as RecentProduct[];
      } catch (error) {
        console.error("Failed to parse recent products:", error);
      }
    }

    // Remove if already exists
    const filtered = currentProducts.filter((p) => p.id !== product.id);
    
    // Add to beginning with timestamp
    const newProduct: RecentProduct = {
      ...product,
      viewedAt: Date.now(),
    };
    
    // Keep only last N products
    const updated = [newProduct, ...filtered].slice(0, MAX_RECENT_PRODUCTS);
    
    // Save to localStorage immediately
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    
    // Update state
    setRecentProducts(updated);
  }, []);

  // Clear all recent products
  const clearRecentProducts = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setRecentProducts([]);
  }, []);

  return {
    recentProducts,
    addRecentProduct,
    clearRecentProducts,
  };
};
