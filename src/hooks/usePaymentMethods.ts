import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface PaymentMethod {
  id: string;
  user_id: string;
  card_name: string;
  card_last_four: string;
  card_brand: string | null;
  is_default: boolean;
  is_last_used: boolean;
  created_at: string;
  updated_at: string;
}

export const usePaymentMethods = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all payment methods for the user
  const { data: paymentMethods = [], isLoading, refetch } = useQuery({
    queryKey: ["payment-methods", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from("user_payment_methods")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("is_last_used", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as PaymentMethod[];
    },
    enabled: !!user?.id,
  });

  // Get the last used payment method
  const lastUsedMethod = paymentMethods.find((m) => m.is_last_used);
  
  // Get the default payment method
  const defaultMethod = paymentMethods.find((m) => m.is_default);

  // Add a new payment method
  const addPaymentMethod = useMutation({
    mutationFn: async (method: {
      card_name: string;
      card_last_four: string;
      card_brand?: string;
      is_default?: boolean;
    }) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      // If setting as default, unset other defaults first
      if (method.is_default) {
        await supabase
          .from("user_payment_methods")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const { data, error } = await supabase
        .from("user_payment_methods")
        .insert({
          user_id: user.id,
          card_name: method.card_name,
          card_last_four: method.card_last_four,
          card_brand: method.card_brand || null,
          is_default: method.is_default || false,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
      toast.success("결제 수단이 등록되었습니다.");
    },
    onError: (error: Error) => {
      toast.error("결제 수단 등록 실패: " + error.message);
    },
  });

  // Update a payment method
  const updatePaymentMethod = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Pick<PaymentMethod, "card_name" | "card_brand" | "is_default">>;
    }) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      // If setting as default, unset other defaults first
      if (updates.is_default) {
        await supabase
          .from("user_payment_methods")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const { data, error } = await supabase
        .from("user_payment_methods")
        .update(updates)
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
      toast.success("결제 수단이 수정되었습니다.");
    },
    onError: (error: Error) => {
      toast.error("결제 수단 수정 실패: " + error.message);
    },
  });

  // Delete a payment method
  const deletePaymentMethod = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      const { error } = await supabase
        .from("user_payment_methods")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
      toast.success("결제 수단이 삭제되었습니다.");
    },
    onError: (error: Error) => {
      toast.error("결제 수단 삭제 실패: " + error.message);
    },
  });

  // Mark a payment method as last used
  const markAsLastUsed = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) throw new Error("로그인이 필요합니다.");

      // Unset all last_used first
      await supabase
        .from("user_payment_methods")
        .update({ is_last_used: false })
        .eq("user_id", user.id);

      // Set the specified one as last used
      const { error } = await supabase
        .from("user_payment_methods")
        .update({ is_last_used: true })
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
    },
  });

  return {
    paymentMethods,
    isLoading,
    refetch,
    lastUsedMethod,
    defaultMethod,
    addPaymentMethod,
    updatePaymentMethod,
    deletePaymentMethod,
    markAsLastUsed,
  };
};
