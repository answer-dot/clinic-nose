import { useState } from "react";
import { useProducts, CombinedProduct } from "@/hooks/useProducts";
import { useHierarchicalCategories } from "@/hooks/useCategories";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import { cn } from "@/lib/utils";

// 카테고리 슬러그 매핑 (DB 슬러그와 일치)
const CATEGORY_SLUGS = ["식품", "화장품", "의류"] as const;

const CategoryPopularProducts = () => {
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: categories = [], isLoading: categoriesLoading } = useHierarchicalCategories();
  
  // 활성 탭 상태
  const [activeTab, setActiveTab] = useState<string>("식품");
  // 더보기 상태 (카테고리별)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  
  // 탭 드래그 스크롤
  const { containerRef, handleMouseDown } = useDragScroll();

  if (productsLoading || categoriesLoading) {
    return (
      <div className="space-y-4 px-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 w-20 bg-muted rounded-full flex-shrink-0 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((j) => (
            <div key={j} className="aspect-square bg-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // 카테고리 슬러그로 상품 필터링 (8개까지)
  const getProductsByCategory = (categorySlug: string, limit: number = 8): CombinedProduct[] => {

    const category = categories.find(
      (c) => c.slug === categorySlug || c.name.toLowerCase() === categorySlug
    );
    
    if (!category) return [];

    // 해당 카테고리 및 하위 카테고리 ID 수집
    const categoryIds = [category.id, ...category.children.map((c) => c.id)];

    // 카테고리별 상품 필터링 및 인기순 정렬 (reviews 기준)
    return products
      .filter((p) => {
        // category_id가 있는 경우 (DB 상품)
        if ('category_id' in p && p.category_id && categoryIds.includes(p.category_id)) return true;
        // 카테고리 문자열로도 매칭
        const productCategory = (p.category || "").toLowerCase();
        return (
          productCategory.includes(categorySlug) ||
          productCategory.includes(category.name.toLowerCase())
        );
      })
      .sort((a, b) => {
        const aPopularity = (a.reviews || 0);
        const bPopularity = (b.reviews || 0);
        return bPopularity - aPopularity;
      })
      .slice(0, limit);
  };

  // 상품 데이터를 ProductCard props로 변환
  const getProductCardProps = (product: CombinedProduct) => {
    const productAny = product as any;
    
    return {
      id: product.id,
      image: productAny.image_url || "",
      name: product.name,
      description: productAny.description || undefined,
      originalPrice: productAny.original_price || undefined,
      salePrice: productAny.sale_price || productAny.price || 0,
      discount: productAny.discount || undefined,
      badge: productAny.badge || undefined,
      brand: productAny.brand || undefined,
      isAdult: productAny.is_adult || false,
    };
  };

  // 카테고리별 정보 매핑 (한글 슬러그 기준)
  const categoryInfo: Record<string, { name: string; path: string }> = {
    "식품": { name: "식품", path: "/category/식품" },
    "화장품": { name: "화장품", path: "/category/화장품" },
    "의류": { name: "의류", path: "/category/의류" },
  };

  // 더보기 토글
  const toggleExpand = (slug: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(slug)) {
        newSet.delete(slug);
      } else {
        newSet.add(slug);
      }
      return newSet;
    });
  };

  // 현재 활성 카테고리의 상품
  const isExpanded = expandedCategories.has(activeTab);
  const displayCount = isExpanded ? 8 : 4;
  const activeProducts = getProductsByCategory(activeTab, displayCount);
  const allProducts = getProductsByCategory(activeTab, 8);
  const hasMore = allProducts.length > 4 && !isExpanded;
  const info = categoryInfo[activeTab];

  return (
    <section className="px-4">
      {/* 섹션 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-foreground">카테고리별 인기상품</h2>
      </div>

      {/* 탭 슬라이더 */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 -mx-4 px-4 cursor-grab active:cursor-grabbing"
        style={{ scrollSnapType: "x proximity" }}
      >
        {CATEGORY_SLUGS.map((slug) => {
          const catInfo = categoryInfo[slug];
          const catProducts = getProductsByCategory(slug, 1);
          
          // 상품이 없는 카테고리는 비활성화 스타일
          const hasProducts = catProducts.length > 0;
          
          return (
            <button
              key={slug}
              onClick={() => hasProducts && setActiveTab(slug)}
              disabled={!hasProducts}
              className={cn(
                "flex-shrink-0 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 scroll-snap-align-start border",
                activeTab === slug
                  ? "bg-[#1a1a1a] text-white border-[#1a1a1a]"
                  : hasProducts
                    ? "bg-white text-[#666666] border-[#e5e5e5] hover:border-[#999999]"
                    : "bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed"
              )}
            >
              {catInfo.name}
            </button>
          );
        })}
      </div>

      {/* 2x2 그리드 상품 목록 */}
      {activeProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            {activeProducts.map((product) => (
              <ProductCard
                key={product.id}
                {...getProductCardProps(product)}
              />
            ))}
          </div>

          {/* 더보기 버튼 - 4개 더 표시 */}
          {hasMore && (
            <Button
              variant="outline"
              onClick={() => toggleExpand(activeTab)}
              className="w-full h-12 mt-4 text-sm font-medium border-border hover:bg-muted transition-colors rounded-xl flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              더보기 (+4개)
            </Button>
          )}
        </>
      ) : (
        <div className="py-12 text-center text-muted-foreground">
          해당 카테고리에 상품이 없습니다.
        </div>
      )}
    </section>
  );
};

export default CategoryPopularProducts;
