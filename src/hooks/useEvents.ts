import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { adminInsert, adminUpdate, adminDelete, isAdminSessionValid } from "./useAdminOperations";

export type Event = Tables<"events">;
export type EventInsert = TablesInsert<"events">;
export type EventUpdate = TablesUpdate<"events">;

export const useEvents = () => {
  return useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as Event[];
    },
  });
};

export const useActiveEvents = () => {
  return useQuery({
    queryKey: ["events", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as Event[];
    },
  });
};

export const useCreateEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (event: EventInsert) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminInsert<Event[]>("events", event as Record<string, unknown>);
        return Array.isArray(result) ? result[0] : result;
      }

      const { data, error } = await supabase
        .from("events")
        .insert(event)
        .select();

      if (error) throw error;
      return data?.[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
};

export const useUpdateEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: EventUpdate & { id: string }) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminUpdate<Event[]>("events", id, updates as Record<string, unknown>);
        return Array.isArray(result) ? result[0] : result;
      }

      // .single() 대신 .select() 사용하여 "Cannot coerce" 오류 방지
      const { data, error } = await supabase
        .from("events")
        .update(updates)
        .eq("id", id)
        .select();

      if (error) throw error;
      return data?.[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
};

export const useDeleteEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        await adminDelete("events", id);
        return;
      }

      const { data, error } = await supabase
        .from("events")
        .delete()
        .eq("id", id)
        .select();

      if (error) throw error;
      
      // RLS로 인해 삭제가 차단되면 data가 빈 배열로 반환됨
      if (!data || data.length === 0) {
        throw new Error("삭제 권한이 없습니다. 관리자 계정으로 로그인해주세요.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
};
