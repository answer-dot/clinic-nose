import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "pending" | "in_progress" | "resolved" | "closed";
  reply_method: "email" | "kakao" | "phone" | null;
  admin_notes: string | null;
  replied_at: string | null;
  is_read: boolean;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateInquiryData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  reply_method?: string;
  user_id?: string;
}

export interface UpdateInquiryData {
  status?: string;
  admin_notes?: string;
  is_read?: boolean;
  replied_at?: string;
}

// Fetch all inquiries (admin)
export const useInquiries = () => {
  return useQuery({
    queryKey: ["inquiries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Inquiry[];
    },
  });
};

// Fetch unread count (admin)
export const useUnreadInquiriesCount = () => {
  return useQuery({
    queryKey: ["inquiries", "unread-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("inquiries")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false);

      if (error) throw error;
      return count || 0;
    },
  });
};

// Create inquiry (public)
export const useCreateInquiry = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateInquiryData) => {
      const { data: result, error } = await supabase
        .from("inquiries")
        .insert([{
          name: data.name,
          email: data.email,
          phone: data.phone || null,
          subject: data.subject,
          message: data.message,
          reply_method: data.reply_method || "email",
          user_id: data.user_id || null,
        }])
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inquiries"] });
      toast({
        title: "문의가 접수되었습니다",
        description: "빠른 시일 내에 답변 드리겠습니다.",
      });
    },
    onError: (error) => {
      console.error("Failed to create inquiry:", error);
      toast({
        title: "문의 접수 실패",
        description: "잠시 후 다시 시도해주세요.",
        variant: "destructive",
      });
    },
  });
};

// Update inquiry (admin) with optimistic updates
export const useUpdateInquiry = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInquiryData }) => {
      const { data: result, error } = await supabase
        .from("inquiries")
        .update(data)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    // Optimistic update: immediately update the UI before server responds
    onMutate: async ({ id, data }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["inquiries"] });

      // Snapshot previous value
      const previousInquiries = queryClient.getQueryData<Inquiry[]>(["inquiries"]);

      // Optimistically update the cache
      if (previousInquiries) {
        queryClient.setQueryData<Inquiry[]>(["inquiries"], (old) =>
          old?.map((inquiry) =>
            inquiry.id === id
              ? { 
                  ...inquiry, 
                  ...data,
                  status: (data.status as Inquiry["status"]) || inquiry.status,
                  updated_at: new Date().toISOString() 
                } as Inquiry
              : inquiry
          )
        );
      }

      // Return context with previous value
      return { previousInquiries };
    },
    onSuccess: (result, variables) => {
      // Update the cache with the actual server response
      queryClient.setQueryData<Inquiry[]>(["inquiries"], (old) =>
        old?.map((inquiry) =>
          inquiry.id === variables.id ? (result as Inquiry) : inquiry
        )
      );
      
      // Show success toast only for status changes
      if (variables.data.status) {
        toast({
          title: "✅ 상태가 즉시 업데이트되었습니다!",
        });
      }
    },
    onError: (error, variables, context) => {
      console.error("Failed to update inquiry:", error);
      // Rollback to previous value on error
      if (context?.previousInquiries) {
        queryClient.setQueryData(["inquiries"], context.previousInquiries);
      }
      toast({
        title: "업데이트 실패",
        description: "잠시 후 다시 시도해주세요.",
        variant: "destructive",
      });
    },
  });
};

// Delete inquiry (admin)
export const useDeleteInquiry = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("inquiries")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inquiries"] });
      toast({
        title: "문의가 삭제되었습니다",
      });
    },
    onError: (error) => {
      console.error("Failed to delete inquiry:", error);
      toast({
        title: "삭제 실패",
        description: "잠시 후 다시 시도해주세요.",
        variant: "destructive",
      });
    },
  });
};
