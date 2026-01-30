import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  added_at: string;
  updated_at: string;
  product?: {
    id: string;
    name: string;
    price: number;
    sale_price: number | null;
    image_url: string | null;
    is_adult: boolean | null;
  };
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const useCartItems = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch cart items with product details
  const { data: cartItems = [], isLoading, refetch } = useQuery({
    queryKey: ["cart-items", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // First, delete expired items (older than 7 days)
      const sevenDaysAgo = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
      await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .lt("added_at", sevenDaysAgo);

      // Then fetch remaining items with product info
      const { data, error } = await supabase
        .from("cart_items")
        .select(`
          *,
          product:products (
            id,
            name,
            price,
            sale_price,
            image_url,
            is_adult
          )
        `)
        .eq("user_id", user.id)
        .order("added_at", { ascending: false });

      if (error) throw error;
      return data as CartItem[];
    },
    enabled: !!user?.id,
  });

  // Add item to cart
  const addToCart = useMutation({
    mutationFn: async ({
      product_id,
      quantity = 1,
    }: {
      product_id: string;
      quantity?: number;
    }) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      // Check if item already exists
      const { data: existing } = await supabase
        .from("cart_items")
        .select("*")
        .eq("user_id", user.id)
        .eq("product_id", product_id)
        .single();

      if (existing) {
        // Update quantity
        const { data, error } = await supabase
          .from("cart_items")
          .update({ 
            quantity: existing.quantity + quantity,
            added_at: new Date().toISOString() // Reset the 7-day timer
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new item
        const { data, error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            product_id,
            quantity,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart-items"] });
    },
  });

  // Update item quantity
  const updateQuantity = useMutation({
    mutationFn: async ({
      id,
      quantity,
    }: {
      id: string;
      quantity: number;
    }) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      if (quantity < 1) {
        // Remove item if quantity is 0 or less
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) throw error;
        return null;
      }

      const { data, error } = await supabase
        .from("cart_items")
        .update({ quantity })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart-items"] });
    },
  });

  // Remove item from cart
  const removeFromCart = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart-items"] });
    },
  });

  // Clear all items
  const clearCart = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart-items"] });
    },
  });

  // Calculate remaining days for each item
  const getItemExpirationDays = (addedAt: string): number => {
    const addedDate = new Date(addedAt);
    const expirationDate = new Date(addedDate.getTime() + SEVEN_DAYS_MS);
    const now = new Date();
    const remainingMs = expirationDate.getTime() - now.getTime();
    return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
  };

  // Total calculations
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce((sum, item) => {
    const price = item.product?.sale_price ?? item.product?.price ?? 0;
    return sum + price * item.quantity;
  }, 0);
  const hasAdultItems = cartItems.some((item) => item.product?.is_adult);

  return {
    cartItems,
    isLoading,
    refetch,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    totalPrice,
    hasAdultItems,
    getItemExpirationDays,
  };
};
