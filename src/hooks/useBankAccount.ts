import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BankAccountInfo {
  bank_name: string;
  bank_account: string;
  bank_holder: string;
}

const defaultBankAccount: BankAccountInfo = {
  bank_name: "",
  bank_account: "",
  bank_holder: "",
};

export const useBankAccount = () => {
  return useQuery({
    queryKey: ["bank-account"],
    queryFn: async (): Promise<BankAccountInfo> => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["bank_name", "bank_account", "bank_holder"]);

      if (error) {
        console.error("Error fetching bank account:", error);
        return defaultBankAccount;
      }

      const result = { ...defaultBankAccount };
      (data || []).forEach((item) => {
        if (item.key in result && item.value) {
          (result as Record<string, string>)[item.key] = item.value;
        }
      });

      return result;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useUpdateBankAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bankInfo: BankAccountInfo) => {
      const updates = Object.entries(bankInfo);

      for (const [key, value] of updates) {
        const { data: existing } = await supabase
          .from("site_settings")
          .select("id")
          .eq("key", key)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from("site_settings")
            .update({ value })
            .eq("key", key);

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("site_settings")
            .insert({ key, value });

          if (error) throw error;
        }
      }

      return bankInfo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bank-account"] });
    },
  });
};
