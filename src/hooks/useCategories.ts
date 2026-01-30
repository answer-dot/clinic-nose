import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Category {
  id: string;
  name: string;
  slug: string;
  path: string | null;
  description: string | null;
  icon_url: string | null;
  image_url: string | null;
  display_order: number | null;
  sort_order: number | null;
  is_active: boolean | null;
  is_adult: boolean | null;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryWithChildren extends Category {
  children: Category[];
}

// Fetch active categories (for frontend) - returns hierarchical structure
export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 0, // 항상 최신 데이터 사용
    refetchOnWindowFocus: true,
  });
};

// Fetch categories with hierarchical structure
export const useHierarchicalCategories = () => {
  return useQuery({
    queryKey: ["categories", "hierarchical"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      
      const categories = data as Category[];
      
      // Build hierarchy: parent categories with their children
      const parentCategories = categories.filter(c => !c.parent_id);
      const childCategories = categories.filter(c => c.parent_id);
      
      const hierarchical: CategoryWithChildren[] = parentCategories.map(parent => ({
        ...parent,
        children: childCategories.filter(child => child.parent_id === parent.id),
      }));
      
      return hierarchical;
    },
    staleTime: 0, // 항상 최신 데이터 사용
    refetchOnWindowFocus: true,
  });
};

// Fetch only parent categories (대분류)
export const useParentCategories = () => {
  return useQuery({
    queryKey: ["categories", "parents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .is("parent_id", null)
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Fetch all categories (for admin)
export const useAllCategories = () => {
  return useQuery({
    queryKey: ["categories", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Create category
export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (category: Omit<Category, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          ...category,
          path: category.path ?? '',
          is_active: category.is_active ?? true,
          is_adult: category.is_adult ?? false,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
};

// Update category
export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Category> & { id: string }) => {
      const { data, error } = await supabase
        .from("categories")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
};

// Delete category
export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

// Get category by ID
export const useCategory = (id: string | undefined) => {
  return useQuery({
    queryKey: ["category", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("id", id)
        .single();
      
      if (error) {
        if (error.code === "PGRST116") return null;
        throw error;
      }
      return data as Category;
    },
    enabled: !!id,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Handle category deletion with product options
export interface CategoryDeleteOptions {
  categoryId: string;
  action: 'move_to_uncategorized' | 'deactivate_products';
}

export const useDeleteCategoryWithProducts = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ categoryId, action }: CategoryDeleteOptions) => {
      // 1. 해당 카테고리에 속한 상품 조회
      const { data: products } = await supabase
        .from("products")
        .select("id")
        .eq("category_id", categoryId);
      
      if (products && products.length > 0) {
        const productIds = products.map(p => p.id);
        
        if (action === 'move_to_uncategorized') {
          // 상품을 미분류로 이동 (category_id = null)
          const { error: updateError } = await supabase
            .from("products")
            .update({ category_id: null, category: null })
            .in("id", productIds);
          
          if (updateError) throw updateError;
        } else if (action === 'deactivate_products') {
          // 상품 판매 중단 (is_active = false)
          const { error: updateError } = await supabase
            .from("products")
            .update({ is_active: false })
            .in("id", productIds);
          
          if (updateError) throw updateError;
        }
      }
      
      // 2. 카테고리 삭제
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryId);
      
      if (error) throw error;
      
      return { deletedProducts: products?.length || 0 };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

// Get product count by category ID
export const useProductCountByCategory = (categoryId: string | undefined) => {
  return useQuery({
    queryKey: ["products", "count", categoryId],
    queryFn: async () => {
      if (!categoryId) return 0;
      const { count, error } = await supabase
        .from("products")
        .select("*", { count: 'exact', head: true })
        .eq("category_id", categoryId);
      
      if (error) throw error;
      return count || 0;
    },
    enabled: !!categoryId,
  });
};
