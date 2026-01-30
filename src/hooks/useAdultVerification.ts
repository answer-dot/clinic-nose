import { useState, useEffect, useCallback } from "react";

/**
 * 통합 성인 인증 관리 훅
 * 
 * 성인인증과 결제 상태는 완전히 독립적입니다.
 * - 결제 성공 = 성인인증 자동 완료 아님
 * - 성인인증은 별도의 연령 확인 절차를 거쳐야 함
 * 
 * sessionStorage 키:
 * - adult_age_verified: 생년월일 기반 연령 확인 (상품 조회/장바구니용)
 * - adult_identity_verified: 본인인증 완료 (결제 시 PASS/아이핀 인증용)
 */

const ADULT_AGE_VERIFIED_KEY = "adult_age_verified";
const ADULT_IDENTITY_VERIFIED_KEY = "adult_identity_verified";
const ADULT_CATEGORY_VERIFIED_KEY = "adult_category_verified";

// Legacy keys for migration
const LEGACY_ADULT_VERIFIED_KEY = "adult_verified";
const LEGACY_IDENTITY_VERIFIED_KEY = "identity_verified";

export interface AdultVerificationState {
  /** 생년월일 기반 연령 확인 완료 여부 (상품 조회용) */
  isAgeVerified: boolean;
  /** 본인인증 완료 여부 (PASS/아이핀 - 결제용) */
  isIdentityVerified: boolean;
  /** 성인 카테고리 접근 인증 여부 */
  isCategoryVerified: boolean;
  /** 연령 인증 완료 처리 */
  verifyAge: () => void;
  /** 본인인증 완료 처리 */
  verifyIdentity: () => void;
  /** 카테고리 인증 완료 처리 */
  verifyCategory: () => void;
  /** 모든 인증 초기화 */
  resetAll: () => void;
}

export const useAdultVerification = (): AdultVerificationState => {
  // Migrate legacy keys on init
  const migrateAndGetInitialState = (): { age: boolean; identity: boolean; category: boolean } => {
    // Migrate legacy keys to new keys
    const legacyAdult = sessionStorage.getItem(LEGACY_ADULT_VERIFIED_KEY);
    const legacyIdentity = sessionStorage.getItem(LEGACY_IDENTITY_VERIFIED_KEY);
    const categoryVerified = sessionStorage.getItem(ADULT_CATEGORY_VERIFIED_KEY);

    if (legacyAdult === "true" && !sessionStorage.getItem(ADULT_AGE_VERIFIED_KEY)) {
      sessionStorage.setItem(ADULT_AGE_VERIFIED_KEY, "true");
      sessionStorage.setItem(ADULT_AGE_VERIFIED_KEY + "_at", new Date().toISOString());
    }
    if (legacyIdentity === "true" && !sessionStorage.getItem(ADULT_IDENTITY_VERIFIED_KEY)) {
      sessionStorage.setItem(ADULT_IDENTITY_VERIFIED_KEY, "true");
      sessionStorage.setItem(ADULT_IDENTITY_VERIFIED_KEY + "_at", new Date().toISOString());
    }

    return {
      age: sessionStorage.getItem(ADULT_AGE_VERIFIED_KEY) === "true" || legacyAdult === "true",
      identity: sessionStorage.getItem(ADULT_IDENTITY_VERIFIED_KEY) === "true" || legacyIdentity === "true",
      category: categoryVerified === "true",
    };
  };

  const [state, setState] = useState<{ age: boolean; identity: boolean; category: boolean }>(() => 
    migrateAndGetInitialState()
  );

  const verifyAge = useCallback(() => {
    sessionStorage.setItem(ADULT_AGE_VERIFIED_KEY, "true");
    sessionStorage.setItem(ADULT_AGE_VERIFIED_KEY + "_at", new Date().toISOString());
    // Also set legacy key for backward compatibility
    sessionStorage.setItem(LEGACY_ADULT_VERIFIED_KEY, "true");
    sessionStorage.setItem(LEGACY_ADULT_VERIFIED_KEY + "_at", new Date().toISOString());
    setState(prev => ({ ...prev, age: true }));
  }, []);

  const verifyIdentity = useCallback(() => {
    sessionStorage.setItem(ADULT_IDENTITY_VERIFIED_KEY, "true");
    sessionStorage.setItem(ADULT_IDENTITY_VERIFIED_KEY + "_at", new Date().toISOString());
    // Also set legacy key for backward compatibility
    sessionStorage.setItem(LEGACY_IDENTITY_VERIFIED_KEY, "true");
    setState(prev => ({ ...prev, identity: true }));
  }, []);

  const verifyCategory = useCallback(() => {
    sessionStorage.setItem(ADULT_CATEGORY_VERIFIED_KEY, "true");
    sessionStorage.setItem(ADULT_CATEGORY_VERIFIED_KEY + "_at", new Date().toISOString());
    // Category verification also implies age verification
    sessionStorage.setItem(ADULT_AGE_VERIFIED_KEY, "true");
    sessionStorage.setItem(LEGACY_ADULT_VERIFIED_KEY, "true");
    setState(prev => ({ ...prev, category: true, age: true }));
  }, []);

  const resetAll = useCallback(() => {
    sessionStorage.removeItem(ADULT_AGE_VERIFIED_KEY);
    sessionStorage.removeItem(ADULT_AGE_VERIFIED_KEY + "_at");
    sessionStorage.removeItem(ADULT_IDENTITY_VERIFIED_KEY);
    sessionStorage.removeItem(ADULT_IDENTITY_VERIFIED_KEY + "_at");
    sessionStorage.removeItem(ADULT_CATEGORY_VERIFIED_KEY);
    sessionStorage.removeItem(ADULT_CATEGORY_VERIFIED_KEY + "_at");
    sessionStorage.removeItem(LEGACY_ADULT_VERIFIED_KEY);
    sessionStorage.removeItem(LEGACY_ADULT_VERIFIED_KEY + "_at");
    sessionStorage.removeItem(LEGACY_IDENTITY_VERIFIED_KEY);
    setState({ age: false, identity: false, category: false });
  }, []);

  // Listen for storage changes
  useEffect(() => {
    const handleStorageChange = () => {
      setState({
        age: sessionStorage.getItem(ADULT_AGE_VERIFIED_KEY) === "true" || 
             sessionStorage.getItem(LEGACY_ADULT_VERIFIED_KEY) === "true",
        identity: sessionStorage.getItem(ADULT_IDENTITY_VERIFIED_KEY) === "true" ||
                  sessionStorage.getItem(LEGACY_IDENTITY_VERIFIED_KEY) === "true",
        category: sessionStorage.getItem(ADULT_CATEGORY_VERIFIED_KEY) === "true",
      });
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return {
    isAgeVerified: state.age,
    isIdentityVerified: state.identity,
    isCategoryVerified: state.category,
    verifyAge,
    verifyIdentity,
    verifyCategory,
    resetAll,
  };
};

/**
 * 상품/카테고리 접근 시 연령 확인 완료 여부 체크
 * (legacy 호환 함수)
 */
export const isAdultAgeVerified = (): boolean => {
  return sessionStorage.getItem(ADULT_AGE_VERIFIED_KEY) === "true" ||
         sessionStorage.getItem(LEGACY_ADULT_VERIFIED_KEY) === "true" ||
         sessionStorage.getItem(ADULT_CATEGORY_VERIFIED_KEY) === "true";
};

/**
 * 결제 시 본인인증 완료 여부 체크
 * (결제 성공과는 무관하게 별도의 인증 절차)
 */
export const isAdultIdentityVerified = (): boolean => {
  return sessionStorage.getItem(ADULT_IDENTITY_VERIFIED_KEY) === "true" ||
         sessionStorage.getItem(LEGACY_IDENTITY_VERIFIED_KEY) === "true";
};

/**
 * 성인 카테고리 접근 인증 여부
 */
export const isAdultCategoryVerified = (): boolean => {
  return sessionStorage.getItem(ADULT_CATEGORY_VERIFIED_KEY) === "true";
};

// Re-export for backward compatibility
export { isAdultCategoryPath, isAdultCategoryName } from "./useAdultCategoryVerification";
