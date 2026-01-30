import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminInsert, adminUpdate, adminDelete, isAdminSessionValid } from "./useAdminOperations";

export interface Keyword {
  id: string;
  keyword: string;
  name: string | null;
  sort_order: number | null;
  is_hot: boolean | null;
  is_new: boolean | null;
  is_active: boolean | null;
  created_at: string;
  updated_at: string | null;
}

export interface KeywordInsert {
  keyword: string;
  name?: string | null;
  sort_order?: number | null;
  is_hot?: boolean;
  is_new?: boolean;
}

// Fetch top 10 keywords for display (sorted by sort_order 1-10)
export const useTopKeywords = (limit: number = 10) => {
  return useQuery({
    queryKey: ["keywords", "top", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("keywords")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(limit);

      if (error) throw error;
      return data as Keyword[];
    },
  });
};

// Fetch random keywords for recommended section (랜덤 5~6개)
export const useRandomKeywords = (count: number = 6) => {
  return useQuery({
    queryKey: ["keywords", "random", count],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("keywords")
        .select("*")
        .eq("is_active", true);

      if (error) throw error;
      
      // Shuffle and pick random count
      const shuffled = [...(data || [])].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count) as Keyword[];
    },
    staleTime: 0, // 매번 새로고침 시 새로운 랜덤 결과
    refetchOnWindowFocus: false,
  });
};

// Fetch all keywords for admin (sorted by sort_order)
export const useAllKeywords = () => {
  return useQuery({
    queryKey: ["keywords", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("keywords")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data as Keyword[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Create keyword (admin) - RLS 우회
export const useCreateKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (keyword: KeywordInsert) => {
      const insertData = {
        keyword: keyword.keyword.toLowerCase().trim(),
        name: keyword.name || keyword.keyword,
        sort_order: keyword.sort_order || 1,
        is_hot: keyword.is_hot || false,
        is_new: keyword.is_new || false,
        is_active: true,
      };

      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminInsert<Keyword[]>("keywords", insertData);
        return Array.isArray(result) ? result[0] : result;
      }

      const { data, error } = await supabase
        .from("keywords")
        .insert(insertData)
        .select();

      if (error) throw error;
      return data?.[0] ?? null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["keywords"] });
    },
  });
};

// Update keyword (admin) - RLS 우회
export const useUpdateKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...keyword
    }: Partial<KeywordInsert> & { id: string }) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminUpdate<Keyword[]>("keywords", id, keyword as Record<string, unknown>);
        return Array.isArray(result) ? result[0] : result;
      }

      const { data, error } = await supabase
        .from("keywords")
        .update(keyword)
        .eq("id", id)
        .select();

      if (error) throw error;
      return data?.[0] ?? null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["keywords"] });
    },
  });
};

// Delete keyword (admin) - RLS 우회
export const useDeleteKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        await adminDelete("keywords", id);
        return id;
      }

      const { error } = await supabase.from("keywords").delete().eq("id", id);

      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["keywords"] });
    },
  });
};
