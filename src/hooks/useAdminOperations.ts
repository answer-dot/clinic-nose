import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export type AdminOperation = "insert" | "update" | "delete" | "upsert";
export type AdminTable = 
  | "products" 
  | "categories" 
  | "banners" 
  | "events" 
  | "notices" 
  | "faqs" 
  | "keywords" 
  | "site_settings" 
  | "creators" 
  | "popular_categories";

interface AdminOperationParams {
  operation: AdminOperation;
  table: AdminTable;
  data?: Record<string, unknown> | Record<string, unknown>[];
  id?: string | string[];
}

// Get admin session from localStorage
const getAdminSession = (): string | null => {
  const session = localStorage.getItem("admin_session");
  return session;
};

// Check if admin session is valid
export const isAdminSessionValid = (): boolean => {
  const session = getAdminSession();
  if (!session) return false;
  
  try {
    const sessionData = JSON.parse(session);
    return sessionData.expiry && Date.now() < sessionData.expiry;
  } catch {
    return false;
  }
};

// Perform admin operation via Edge Function (bypasses RLS)
export const adminOperation = async <T = unknown>({
  operation,
  table,
  data,
  id,
}: AdminOperationParams): Promise<T> => {
  const adminSession = getAdminSession();
  
  if (!adminSession || !isAdminSessionValid()) {
    throw new Error("관리자 인증이 필요합니다");
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-operations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-session": adminSession,
      "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ operation, table, data, id }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "서버 오류가 발생했습니다");
  }

  return result.data as T;
};

// Helper functions for common operations
export const adminInsert = async <T = unknown>(
  table: AdminTable,
  data: Record<string, unknown> | Record<string, unknown>[]
): Promise<T> => {
  return adminOperation<T>({ operation: "insert", table, data });
};

export const adminUpdate = async <T = unknown>(
  table: AdminTable,
  id: string,
  data: Record<string, unknown>
): Promise<T> => {
  return adminOperation<T>({ operation: "update", table, id, data });
};

export const adminDelete = async (
  table: AdminTable,
  id: string | string[]
): Promise<{ deleted: number }> => {
  return adminOperation<{ deleted: number }>({ operation: "delete", table, id });
};

export const adminUpsert = async <T = unknown>(
  table: AdminTable,
  data: Record<string, unknown> | Record<string, unknown>[]
): Promise<T> => {
  return adminOperation<T>({ operation: "upsert", table, data });
};

// Fallback to direct Supabase calls for read operations (which still work with public SELECT policies)
export const useDirectSupabase = () => {
  return supabase;
};
