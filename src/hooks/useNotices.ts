import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Notice {
  id: string;
  title: string;
  content: string;
  is_active: boolean | null;
  is_important: boolean | null;
  view_count: number | null;
  created_at: string;
  updated_at: string;
}

export function useNotices(activeOnly = false) {
  return useQuery({
    queryKey: ["notices", activeOnly],
    queryFn: async () => {
      let query = supabase
        .from("notices")
        .select("*")
        .order("is_important", { ascending: false })
        .order("created_at", { ascending: false });

      if (activeOnly) {
        query = query.eq("is_active", true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Notice[];
    },
  });
}

export function useCreateNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notice: { title: string; content: string; is_active?: boolean; is_important?: boolean }) => {
      const { data, error } = await supabase
        .from("notices")
        .insert({
          title: notice.title,
          content: notice.content,
          is_active: notice.is_active ?? true,
          is_important: notice.is_important ?? false,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
  });
}

export function useUpdateNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...notice }: Partial<Notice> & { id: string }) => {
      const { data, error } = await supabase
        .from("notices")
        .update(notice)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
  });
}

export function useDeleteNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
  });
}
