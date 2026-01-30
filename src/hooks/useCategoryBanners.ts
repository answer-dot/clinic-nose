import { supabase } from "@/integrations/supabase/client";

export const uploadCategoryBannerImage = async (file: File): Promise<string> => {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("category-banners")
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("category-banners").getPublicUrl(fileName);

  return data.publicUrl;
};
