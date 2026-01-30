import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

// 쿠폰 설정 가져오기 함수 (export for use in Auth.tsx)
export const fetchCouponSettings = async () => {
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value")
    .in("key", ["welcome_coupon_enabled", "welcome_coupon_amount", "welcome_coupon_validity_days"]);

  if (error || !data) {
    return { enabled: true, amount: 3000, validityDays: 30 }; // 기본값
  }

  let enabled = true;
  let amount = 3000;
  let validityDays = 30;

  data.forEach((item) => {
    if (item.key === "welcome_coupon_enabled") {
      enabled = item.value === "true";
    } else if (item.key === "welcome_coupon_amount") {
      amount = parseInt(item.value || "3000", 10);
    } else if (item.key === "welcome_coupon_validity_days") {
      validityDays = parseInt(item.value || "30", 10);
    }
  });

  return { enabled, amount, validityDays };
};

// 쿠폰 직접 발급 함수 (export for use in Auth.tsx)
export const issueWelcomeCouponDirect = async (userId: string) => {
  console.log("[쿠폰 발급] 시작 - userId:", userId);
  
  // 이미 웰컴 쿠폰이 있는지 확인
  const { data: existingCoupon } = await supabase
    .from('user_coupons')
    .select('id')
    .eq('user_id', userId)
    .eq('coupon_type', 'welcome')
    .maybeSingle();
  
  if (existingCoupon) {
    console.log("[쿠폰 발급] 이미 웰컴 쿠폰 존재:", existingCoupon.id);
    return { success: true, alreadyExists: true };
  }
  
  // 쿠폰 설정 조회
  const couponSettings = await fetchCouponSettings();
  console.log("[쿠폰 발급] 쿠폰 설정:", couponSettings);
  
  if (!couponSettings.enabled) {
    console.log("[쿠폰 발급] 쿠폰 기능 비활성화됨");
    return { success: false, reason: 'disabled' };
  }
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + couponSettings.validityDays);
  
  const { data, error } = await supabase.from('user_coupons').insert({
    user_id: userId,
    coupon_type: 'welcome',
    coupon_name: '신규가입 환영 쿠폰',
    discount_amount: couponSettings.amount,
    expires_at: expiresAt.toISOString(),
  }).select();
  
  if (error) {
    console.error("[쿠폰 발급] 실패:", error);
    return { success: false, error };
  }
  
  console.log("[쿠폰 발급] 성공! 생성된 쿠폰:", data);
  return { success: true, coupon: data };
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (email: string, password: string, metadata?: { name?: string; phone?: string }) => Promise<{ error: Error | null; userId?: string }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  invalidateCoupons: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const invalidateCoupons = () => {
    console.log("[쿠폰 쿼리] 캐시 무효화 실행");
    queryClient.invalidateQueries({ queryKey: ['user-coupons'] });
    queryClient.invalidateQueries({ queryKey: ['welcome-coupon'] });
    queryClient.invalidateQueries({ queryKey: ['available-coupons'] });
    queryClient.invalidateQueries({ queryKey: ['expiring-coupons'] });
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
        
        // 로그인 시 소급 적용: 쿠폰이 없으면 발급
        if (_event === 'SIGNED_IN' && session?.user) {
          console.log("[Auth] SIGNED_IN 이벤트 - 소급 쿠폰 체크");
          
          // 비동기로 소급 적용 (기존 사용자용)
          setTimeout(async () => {
            const result = await issueWelcomeCouponDirect(session.user.id);
            if (result.success && !result.alreadyExists) {
              console.log("[Auth] 소급 쿠폰 발급 완료");
              invalidateCoupons();
            }
          }, 100);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, metadata?: { name?: string; phone?: string }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: metadata,
      },
    });
    
    // 회원가입 성공 시 userId 반환 (Auth.tsx에서 직접 쿠폰 발급에 사용)
    return { 
      error: error as Error | null,
      userId: data?.user?.id 
    };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signUp, signIn, signInWithGoogle, signOut, invalidateCoupons }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
