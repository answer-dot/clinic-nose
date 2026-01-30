import { useState, useEffect, useCallback } from "react";

const ADULT_CATEGORY_SESSION_KEY = "adult_category_verified";

export const useAdultCategoryVerification = () => {
  const [isVerified, setIsVerified] = useState<boolean>(() => {
    return sessionStorage.getItem(ADULT_CATEGORY_SESSION_KEY) === "true";
  });

  const verify = useCallback(() => {
    sessionStorage.setItem(ADULT_CATEGORY_SESSION_KEY, "true");
    sessionStorage.setItem("adult_category_verified_at", new Date().toISOString());
    setIsVerified(true);
  }, []);

  const reset = useCallback(() => {
    sessionStorage.removeItem(ADULT_CATEGORY_SESSION_KEY);
    sessionStorage.removeItem("adult_category_verified_at");
    setIsVerified(false);
  }, []);

  // Listen for storage changes (in case verification happens in another tab)
  useEffect(() => {
    const handleStorageChange = () => {
      setIsVerified(sessionStorage.getItem(ADULT_CATEGORY_SESSION_KEY) === "true");
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return { isVerified, verify, reset };
};

// Helper function to check if a category path is an adult category
export const isAdultCategoryPath = (path: string): boolean => {
  const adultPaths = ["/category/adult", "/category/성인"];
  const normalizedPath = path.toLowerCase();
  return adultPaths.some(adultPath => normalizedPath.includes(adultPath) || normalizedPath === adultPath);
};

// Check if a category name indicates adult content
export const isAdultCategoryName = (name: string): boolean => {
  const adultNames = ["성인", "adult", "19"];
  const normalizedName = name.toLowerCase();
  return adultNames.some(adultName => normalizedName.includes(adultName));
};
