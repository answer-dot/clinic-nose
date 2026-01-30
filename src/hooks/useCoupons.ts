import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserCoupon {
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

export const useCoupons = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['user-coupons', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('user_coupons')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as UserCoupon[];
    },
    enabled: !!user,
    staleTime: 0, // 항상 최신 데이터 가져오기
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });
};

// 사용 가능한 쿠폰 목록 (결제 페이지용)
export const useAvailableCoupons = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['available-coupons', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('user_coupons')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_used', false)
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order('discount_amount', { ascending: false });
      
      if (error) throw error;
      return data as UserCoupon[];
    },
    enabled: !!user,
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });
};

// 만료 임박 쿠폰 조회 (3일 이내)
export const useExpiringCoupons = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['expiring-coupons', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const now = new Date();
      const threeDaysLater = new Date();
      threeDaysLater.setDate(now.getDate() + 3);
      
      const { data, error } = await supabase
        .from('user_coupons')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_used', false)
        .not('expires_at', 'is', null)
        .gt('expires_at', now.toISOString())
        .lte('expires_at', threeDaysLater.toISOString())
        .order('expires_at', { ascending: true });
      
      if (error) throw error;
      return data as UserCoupon[];
    },
    enabled: !!user,
  });
};

export const useWelcomeCoupon = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['welcome-coupon', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('user_coupons')
        .select('*')
        .eq('user_id', user.id)
        .eq('coupon_type', 'welcome')
        .maybeSingle();
      
      if (error) throw error;
      return data as UserCoupon | null;
    },
    enabled: !!user,
  });
};

export const useIssueWelcomeCoupon = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (userId: string) => {
      // Check if welcome coupon already exists
      const { data: existing } = await supabase
        .from('user_coupons')
        .select('id')
        .eq('user_id', userId)
        .eq('coupon_type', 'welcome')
        .maybeSingle();
      
      if (existing) {
        return { alreadyIssued: true };
      }
      
      // Issue new welcome coupon (expires in 30 days)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      
      const { data, error } = await supabase
        .from('user_coupons')
        .insert({
          user_id: userId,
          coupon_type: 'welcome',
          coupon_name: '신규가입 환영 쿠폰',
          discount_amount: 3000,
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();
      
      if (error) throw error;
      return { alreadyIssued: false, coupon: data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['welcome-coupon'] });
      queryClient.invalidateQueries({ queryKey: ['available-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['expiring-coupons'] });
    },
  });
};

// 쿠폰 사용 처리
export const useUseCoupon = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (couponId: string) => {
      const { data, error } = await supabase
        .from('user_coupons')
        .update({
          is_used: true,
          used_at: new Date().toISOString(),
        })
        .eq('id', couponId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['available-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['expiring-coupons'] });
    },
  });
};
