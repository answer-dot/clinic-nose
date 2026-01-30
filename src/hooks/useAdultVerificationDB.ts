import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * 성인 인증 상태 관리 Hook (DB 기반)
 * 
 * ⚠️ 중요 보안 원칙:
 * 1. 성인 카테고리 접근 권한은 오직 profiles.is_adult 필드로만 판단
 * 2. orders 테이블(구매 이력)은 절대 조회하지 않음
 * 3. 결제 완료와 성인인증은 1%의 상관관계도 없음
 * 4. sessionStorage는 캐시 용도로만 사용, 실제 권한은 DB에서 확인
 */

interface AdultVerificationDBState {
  isAdultVerified: boolean;  // DB의 profiles.is_adult 값
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// sessionStorage 키 (캐시 용도)
const ADULT_DB_VERIFIED_CACHE_KEY = "adult_db_verified_cache";
const ADULT_DB_VERIFIED_CACHE_TIMESTAMP = "adult_db_verified_cache_timestamp";
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5분 캐시

export const useAdultVerificationDB = (): AdultVerificationDBState => {
  const { user } = useAuth();
  const [isAdultVerified, setIsAdultVerified] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAdultStatus = useCallback(async () => {
    if (!user?.id) {
      setIsAdultVerified(false);
      setIsLoading(false);
      return;
    }

    // 캐시 확인 (5분 이내면 캐시 사용)
    const cachedTimestamp = sessionStorage.getItem(ADULT_DB_VERIFIED_CACHE_TIMESTAMP);
    const cachedValue = sessionStorage.getItem(ADULT_DB_VERIFIED_CACHE_KEY);
    
    if (cachedTimestamp && cachedValue) {
      const timestamp = parseInt(cachedTimestamp, 10);
      if (Date.now() - timestamp < CACHE_DURATION_MS) {
        setIsAdultVerified(cachedValue === "true");
        setIsLoading(false);
        return;
      }
    }

    try {
      setIsLoading(true);
      setError(null);

      // ⚠️ 중요: 오직 profiles 테이블의 is_adult 필드만 확인
      // orders 테이블은 절대 조회하지 않음!
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("is_adult")
        .eq("user_id", user.id)
        .maybeSingle();

      if (fetchError) {
        console.error("[성인인증 DB] 조회 오류:", fetchError);
        setError(fetchError.message);
        setIsAdultVerified(false);
      } else {
        const isAdult = data?.is_adult === true;
        setIsAdultVerified(isAdult);
        
        // 캐시 저장
        sessionStorage.setItem(ADULT_DB_VERIFIED_CACHE_KEY, isAdult ? "true" : "false");
        sessionStorage.setItem(ADULT_DB_VERIFIED_CACHE_TIMESTAMP, Date.now().toString());
      }
    } catch (err) {
      console.error("[성인인증 DB] 예외 발생:", err);
      setError("성인인증 상태 확인 중 오류가 발생했습니다.");
      setIsAdultVerified(false);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // 사용자 변경 시 상태 재확인
  useEffect(() => {
    fetchAdultStatus();
  }, [fetchAdultStatus]);

  // 캐시 무효화 및 재조회
  const refetch = useCallback(async () => {
    sessionStorage.removeItem(ADULT_DB_VERIFIED_CACHE_KEY);
    sessionStorage.removeItem(ADULT_DB_VERIFIED_CACHE_TIMESTAMP);
    await fetchAdultStatus();
  }, [fetchAdultStatus]);

  return {
    isAdultVerified,
    isLoading,
    error,
    refetch,
  };
};

/**
 * 로그아웃 또는 세션 종료 시 캐시 초기화
 */
export const clearAdultVerificationCache = () => {
  sessionStorage.removeItem(ADULT_DB_VERIFIED_CACHE_KEY);
  sessionStorage.removeItem(ADULT_DB_VERIFIED_CACHE_TIMESTAMP);
};

/**
 * 성인 카테고리 접근 가능 여부 확인 (동기 함수 - 캐시만 확인)
 * 주의: 실제 권한은 useAdultVerificationDB 훅을 통해 비동기로 확인해야 함
 */
export const isAdultVerifiedFromCache = (): boolean => {
  const cachedTimestamp = sessionStorage.getItem(ADULT_DB_VERIFIED_CACHE_TIMESTAMP);
  const cachedValue = sessionStorage.getItem(ADULT_DB_VERIFIED_CACHE_KEY);
  
  if (!cachedTimestamp || !cachedValue) {
    return false;
  }
  
  const timestamp = parseInt(cachedTimestamp, 10);
  if (Date.now() - timestamp >= CACHE_DURATION_MS) {
    return false;
  }
  
  return cachedValue === "true";
};
