import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MemberProfile {
  id: string;
  user_id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface MemberCoupon {
  id: string;
  user_id: string;
  coupon_type: string;
  coupon_name: string;
  discount_amount: number;
  is_used: boolean;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface MemberOrder {
  id: string;
  user_id: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export interface MemberWithStats extends MemberProfile {
  couponCount: number;
  totalOrderAmount: number;
  loginMethod: 'email' | 'google';
}

// Fetch all members with stats via Edge Function (bypasses RLS)
export const useMembers = () => {
  return useQuery({
    queryKey: ["admin-members"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-admin-members");

      if (error) {
        console.error("Edge function error:", error);
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.error || "Failed to fetch members");
      }

      return data.members as MemberWithStats[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Fetch member coupons via Edge Function (bypasses RLS)
export const useMemberCoupons = (userId: string) => {
  return useQuery({
    queryKey: ["member-coupons", userId],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-admin-members", {
        body: null,
        headers: {},
      });

      // Use query params via URL for edge function
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-admin-members?action=getCoupons&userId=${userId}`,
        {
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch member coupons");
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || "Failed to fetch coupons");
      }

      return result.coupons as MemberCoupon[];
    },
    enabled: !!userId,
  });
};

// Delete member (profile + auth user completely)
export const useDeleteMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      // Use Edge Function to delete auth user completely (allows re-registration)
      const { data, error } = await supabase.functions.invoke("delete-member", {
        body: { userId },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "삭제에 실패했습니다.");
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });
};

// Issue manual coupon
export const useIssueMemberCoupon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      couponName,
      discountAmount,
      validityDays,
    }: {
      userId: string;
      couponName: string;
      discountAmount: number;
      validityDays: number;
    }) => {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + validityDays);

      const { data, error } = await supabase
        .from("user_coupons")
        .insert({
          user_id: userId,
          coupon_type: "manual",
          coupon_name: couponName,
          discount_amount: discountAmount,
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
      queryClient.invalidateQueries({ queryKey: ["member-coupons", variables.userId] });
    },
  });
};
