import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useHierarchicalCategories } from "@/hooks/useCategories";
import { Skeleton } from "@/components/ui/skeleton";
import CategoryHeader from "@/components/CategoryHeader";
import CategorySortFilter, { SortOption } from "@/components/CategorySortFilter";
import ProductCard from "@/components/ProductCard";
import ProductPagination from "@/components/ProductPagination";
import { useParams, Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Utensils } from "lucide-react";

const ITEMS_PER_PAGE = 10;

// ChipNavigation 컴포넌트 - DB에서 중분류 가져오기
interface ChipNavigationProps {
  subcategories: { id: string; name: string; slug: string; path: string | null }[];
  currentSubcategory?: string;
}

const ChipNavigation = ({ subcategories, currentSubcategory }: ChipNavigationProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
    scrollRef.current.style.cursor = 'grabbing';
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  }, [isDragging, startX, scrollLeft]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    if (scrollRef.current) {
      scrollRef.current.style.cursor = 'grab';
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!scrollRef.current) return;
    if (e.deltaY !== 0) {
      e.preventDefault();
      scrollRef.current.scrollLeft += e.deltaY * 0.4;
    }
  }, []);

  // "전체" 옵션을 포함한 목록 생성
  const allSubcategories = [
    { id: "all", name: "전체", slug: "", path: "/category/food" },
    ...subcategories.map(sub => ({
      ...sub,
      path: sub.path || `/category/food/${sub.slug}`
    }))
  ];

  return (
    <div className="py-3 overflow-hidden">
      <div 
        ref={scrollRef}
        className="flex scrollbar-hide select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{
          display: 'flex',
          gap: '8px',
          paddingLeft: '16px',
          paddingRight: '16px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          scrollSnapType: 'x proximity',
          scrollBehavior: 'smooth',
          scrollPaddingLeft: '16px',
          touchAction: 'pan-x',
          overscrollBehaviorX: 'contain',
          cursor: 'grab',
        }}
      >
        {allSubcategories.map((sub) => {
          const isActive = currentSubcategory === sub.slug || (!currentSubcategory && sub.slug === "");
          return (
            <Link
              key={sub.id}
              to={sub.path}
              onClick={(e) => isDragging && e.preventDefault()}
              className={cn(
                "flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all border",
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-foreground border-border hover:border-foreground/50"
              )}
              style={{ scrollSnapAlign: 'start' }}
            >
              {sub.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const FoodPage = () => {
  const { subcategory } = useParams<{ subcategory?: string }>();
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOption, setSortOption] = useState<SortOption>("newest");
  const { data: dbProducts, isLoading } = useProducts();
  const { data: categories } = useHierarchicalCategories();

  // DB에서 식품 카테고리의 중분류 가져오기
  const foodSubcategories = useMemo(() => {
    if (!categories) return [];
    const foodCategory = categories.find(c => 
      c.slug === "food" || c.name === "식품"
    );
    return foodCategory?.children || [];
  }, [categories]);

  // 중분류 slug와 name 매핑 (필터링용)
  const subcategoryNameMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    foodSubcategories.forEach(sub => {
      // slug를 키로 하고, name과 관련 키워드를 값으로
      map[sub.slug] = [sub.name, sub.slug];
    });
    return map;
  }, [foodSubcategories]);

  // 전체 식품 상품 필터링 (카운트 계산용)
  const allFoodProducts = useMemo(() => {
    const foodCategoryNames = foodSubcategories.map(s => s.name.toLowerCase());
    return (dbProducts || []).filter((p) => {
      const category = p.category?.toLowerCase() || "";
      // 식품 대분류 또는 중분류에 해당하는 상품
      return (
        category.includes("식품") || 
        category.includes("food") ||
        foodCategoryNames.some(name => category.includes(name))
      );
    });
  }, [dbProducts, foodSubcategories]);

  // Filter products
  const products = useMemo(() => {
    const filtered = (dbProducts || [])
      .filter((p) => {
        const category = p.category?.toLowerCase() || "";
        
        // 중분류가 선택된 경우 해당 필터 적용
        if (subcategory && subcategoryNameMap[subcategory]) {
          const filters = subcategoryNameMap[subcategory];
          return filters.some(f => 
            category.includes(f.toLowerCase()) || 
            p.category === f
          );
        }
        
        // 전체: 식품 관련 모든 카테고리
        const foodCategoryNames = foodSubcategories.map(s => s.name.toLowerCase());
        return (
          category.includes("식품") || 
          category.includes("food") ||
          foodCategoryNames.some(name => category.includes(name))
        );
      })
      .map((p) => ({
        id: p.id,
        image: p.image_url || "/placeholder.svg",
        brand: p.brand || "",
        category: p.category || "식품",
        name: p.name,
        originalPrice: p.original_price || 0,
        salePrice: p.sale_price,
        discount: p.discount || 0,
        reviews: p.reviews || 0,
        badge: p.badge !== "공구특가" ? (p.badge || "") : "",
        isAdult: p.is_adult || false,
        description: p.description || p.brand || "",
        createdAt: 'created_at' in p ? p.created_at : new Date().toISOString(),
        viewCount: 'view_count' in p ? (p.view_count || 0) : 0,
      }));

    // 정렬 로직
    return filtered.sort((a, b) => {
      switch (sortOption) {
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "popular":
          return (b.viewCount || 0) - (a.viewCount || 0);
        case "price-low":
          return (a.salePrice || a.originalPrice) - (b.salePrice || b.originalPrice);
        case "price-high":
          return (b.salePrice || b.originalPrice) - (a.salePrice || a.originalPrice);
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [dbProducts, subcategory, sortOption, subcategoryNameMap, foodSubcategories]);

  // 페이지네이션
  const totalPages = Math.ceil(products.length / ITEMS_PER_PAGE);
  const paginatedProducts = products.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // 서브카테고리 변경 시 페이지 리셋
  useEffect(() => {
    setCurrentPage(1);
  }, [subcategory]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
        <div className="p-4 space-y-3">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="p-4 force-two-column-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse min-w-0">
              <div className="aspect-square bg-muted rounded-2xl mb-3" />
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-5 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background pb-24">
      {/* 헤더 + 배너 */}
      <CategoryHeader
        categoryPath="/category/food"
        icon={null}
        defaultTitle="식품관"
        defaultDescription="맛있는 간식과 안주를 만나보세요"
        gradientClass="from-orange-50 to-red-50"
        showBackButton={true}
      />

      {/* 중분류 필터 칩 - DB에서 가져온 데이터 사용 */}
      <ChipNavigation 
        subcategories={foodSubcategories} 
        currentSubcategory={subcategory} 
      />

      {/* 정렬 필터 섹션 */}
      <CategorySortFilter
        totalCount={products.length}
        currentSort={sortOption}
        onSortChange={(sort) => {
          setSortOption(sort);
          setCurrentPage(1);
        }}
      />

      {/* 상품 목록 */}
      <div className="px-4 pb-4">
        {paginatedProducts.length === 0 ? (
          <div className="py-12 text-center">
            <Utensils className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">해당 카테고리에 상품이 없습니다</p>
          </div>
        ) : (
          <div className="force-two-column-grid">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image}
                name={product.name}
                description={product.description}
                originalPrice={product.originalPrice}
                salePrice={product.salePrice}
                discount={product.discount}
                badge={product.badge}
                brand={product.brand}
                isAdult={product.isAdult}
              />
            ))}
          </div>
        )}
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="px-4">
          <ProductPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
};

export default FoodPage;