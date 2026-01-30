import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { useHierarchicalCategories, type CategoryWithChildren } from "@/hooks/useCategories";
import { useAdultCategoryVerification, isAdultCategoryPath } from "@/hooks/useAdultCategoryVerification";
import { useAdultVerificationDB } from "@/hooks/useAdultVerificationDB";
import { useAuth } from "@/contexts/AuthContext";
import AdultCategoryGate from "@/components/AdultCategoryGate";
import { Button } from "@/components/ui/button";
import { Home, PackageSearch } from "lucide-react";

// 카테고리별 기본 배너 이미지 imports
import foodBanner from "@/assets/category-banner-food-new.jpg";
import cosmeticsBanner from "@/assets/category-banner-cosmetics-new.jpg";
import clothingBanner from "@/assets/category-banner-clothing-new.jpg";
import adultBanner from "@/assets/category-banner-adult-new.jpg";

// 카테고리별 기본 배너 매핑
const CATEGORY_BANNER_MAP: Record<string, string> = {
  "food": foodBanner,
  "식품": foodBanner,
  "음식": foodBanner,
  "cosmetics": cosmeticsBanner,
  "화장품": cosmeticsBanner,
  "clothing": clothingBanner,
  "의류": clothingBanner,
  "adult": adultBanner,
  "성인": adultBanner,
};
import ProductCard from "@/components/ProductCard";
import ProductPagination from "@/components/ProductPagination";
import CategoryHeader from "@/components/CategoryHeader";
import CategorySortFilter, { SortOption } from "@/components/CategorySortFilter";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 10;

// ChipNavigation 컴포넌트 - DB에서 중분류 가져오기
interface ChipNavigationProps {
  categorySlug: string;
  subcategories: { id: string; name: string; slug: string }[];
  currentSubcategory?: string;
}

const ChipNavigation = ({ categorySlug, subcategories, currentSubcategory }: ChipNavigationProps) => {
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
    { id: "all", name: "전체", slug: "" },
    ...subcategories
  ];

  if (subcategories.length === 0) return null;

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
          const path = sub.slug ? `/category/${categorySlug}/${sub.slug}` : `/category/${categorySlug}`;
          
          return (
            <Link
              key={sub.id}
              to={path}
              onClick={(e) => isDragging && e.preventDefault()}
              className={cn(
                "flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all border",
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-foreground border-border hover:border-foreground/50"
              )}
            >
              {sub.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const Category = () => {
  const { name, subcategory } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: dbProducts, isLoading: productsLoading } = useProducts();
  const { data: categories } = useHierarchicalCategories();
  const { isVerified: isSessionVerified, verify } = useAdultCategoryVerification();
  
  // ⚠️ 중요: DB에서 is_adult 상태 확인 (orders 테이블 조회 X)
  const { isAdultVerified: isDBAdultVerified, isLoading: isDBLoading } = useAdultVerificationDB();
  
  const [currentPage, setCurrentPage] = useState(1);
  const [showAdultGate, setShowAdultGate] = useState(false);
  const [categoryInfo, setCategoryInfo] = useState<{ name: string; isAdult: boolean } | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>("newest");

  // DB에서 현재 카테고리의 중분류 가져오기
  const currentCategoryData = useMemo(() => {
    if (!categories || !name) return null;
    return categories.find(c => 
      c.slug === name.toLowerCase() || 
      c.name === name
    );
  }, [categories, name]);

  // 현재 카테고리의 중분류 목록
  const subcategories = useMemo(() => {
    return currentCategoryData?.children || [];
  }, [currentCategoryData]);

  // 중분류 slug와 name 매핑 (필터링용)
  const subcategoryNameMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    subcategories.forEach(sub => {
      map[sub.slug] = [sub.name, sub.slug];
    });
    return map;
  }, [subcategories]);

  // 카테고리 변경 시 페이지 리셋
  useEffect(() => {
    setCurrentPage(1);
  }, [name, subcategory]);

  // Determine if current category is adult category and check access
  useEffect(() => {
    if (!name || !categories) return;
    if (isDBLoading) return; // DB 로딩 완료 대기

    const currentPath = `/category/${name}`;
    let isAdult = false;
    let displayName = name;

    if (isAdultCategoryPath(currentPath)) {
      isAdult = true;
    }

    for (const parent of categories) {
      if (parent.slug === name.toLowerCase() || parent.path === currentPath) {
        displayName = parent.name;
        if (parent.name === "성인" || parent.slug === "adult" || parent.is_adult) {
          isAdult = true;
        }
        break;
      }
      for (const child of parent.children) {
        if (child.slug === name.toLowerCase() || child.path === currentPath) {
          displayName = child.name;
          if (parent.name === "성인" || parent.slug === "adult" || parent.is_adult) {
            isAdult = true;
          }
          break;
        }
      }
    }

    setCategoryInfo({ name: displayName, isAdult });
    
    // ⚠️ 중요: 성인 카테고리 접근 권한 확인
    // 1. 로그인 사용자: DB의 profiles.is_adult가 true인 경우만 허용
    // 2. 비로그인 사용자: 세션 인증(AdultCategoryGate)을 통과해야 함
    // 3. orders 테이블(구매 이력)은 절대 조회하지 않음!
    if (isAdult) {
      if (user) {
        // 로그인 사용자: DB에서 is_adult 확인
        if (!isDBAdultVerified) {
          setShowAdultGate(true);
        } else {
          setShowAdultGate(false);
        }
      } else {
        // 비로그인 사용자: sessionStorage 확인
        if (!isSessionVerified) {
          setShowAdultGate(true);
        } else {
          setShowAdultGate(false);
        }
      }
    } else {
      setShowAdultGate(false);
    }
  }, [name, categories, isDBLoading, isDBAdultVerified, isSessionVerified, user]);

  const handleVerified = () => {
    verify();
    setShowAdultGate(false);
  };

  // DB 상품만 사용
  const allProducts = useMemo(() => {
    return (dbProducts || []).map(p => ({
      id: p.id,
      name: p.name,
      brand: p.brand || "",
      category: p.category || "",
      subcategoryTag: p.description || "",
      salePrice: p.sale_price,
      originalPrice: p.original_price || 0,
      discount: p.discount || 0,
      image: p.image_url || "/placeholder.svg",
      badge: p.badge !== "공구특가" ? (p.badge || "") : "",
      isAdult: p.is_adult || false,
      reviews: p.reviews || 0,
      description: p.description || p.brand || "",
      createdAt: 'created_at' in p ? p.created_at : new Date().toISOString(),
      viewCount: 'view_count' in p ? (p.view_count || 0) : 0,
    }));
  }, [dbProducts]);

  // Category matching helper - DB 기반으로 동적 생성
  const getCategoryMatches = useCallback((searchName: string): string[] => {
    if (!currentCategoryData) {
      // 기본 매핑
      const defaultMappings: Record<string, string[]> = {
        "cosmetics": ["화장품", "cosmetics", "cosmetic"],
        "clothing": ["의류", "clothing", "clothes"],
        "food": ["음식", "식품", "food"],
        "adult": ["성인", "adult"],
      };
      const lowerName = searchName.toLowerCase();
      return defaultMappings[lowerName] || [searchName];
    }
    
    // DB 카테고리 데이터 기반 매핑
    const categoryName = currentCategoryData.name;
    const categorySlug = currentCategoryData.slug;
    const childNames = currentCategoryData.children.map(c => c.name);
    const childSlugs = currentCategoryData.children.map(c => c.slug);
    
    return [categoryName, categorySlug, ...childNames, ...childSlugs];
  }, [currentCategoryData]);

  // 메인 카테고리 필터링 함수
  const getMainCategoryProducts = useCallback((products: typeof allProducts) => {
    return products.filter(product => {
      if (!name) return false;
      
      // 성인 카테고리인 경우 is_adult 플래그로 필터링
      const isAdultCategory = name.toLowerCase() === "adult" || name === "성인";
      if (isAdultCategory) {
        return product.isAdult === true;
      }
      
      // 다른 카테고리는 카테고리명으로 필터링
      const productCategory = product.category?.toLowerCase() || "";
      const categoryMatches = getCategoryMatches(name);
      return categoryMatches.some(match => 
        productCategory.includes(match.toLowerCase()) || 
        productCategory === match.toLowerCase()
      );
    });
  }, [name, getCategoryMatches]);

  // 메인 카테고리 전체 상품 개수
  const totalCategoryCount = useMemo(() => {
    return getMainCategoryProducts(allProducts).length;
  }, [allProducts, getMainCategoryProducts]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    const mainCategoryProducts = getMainCategoryProducts(allProducts);
    
    let filtered = mainCategoryProducts;
    
    // 중분류 필터링 - DB에서 가져온 데이터 사용
    if (subcategory && subcategoryNameMap[subcategory]) {
      const subcategoryFilters = subcategoryNameMap[subcategory];
      filtered = mainCategoryProducts.filter(product => {
        const searchableText = `${product.name} ${product.brand} ${product.category} ${product.subcategoryTag}`.toLowerCase();
        return subcategoryFilters.some(filter => 
          searchableText.includes(filter.toLowerCase())
        );
      });
    }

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
  }, [allProducts, subcategory, getMainCategoryProducts, sortOption, subcategoryNameMap]);

  // 페이지네이션
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (showAdultGate) {
    return <AdultCategoryGate onVerified={handleVerified} />;
  }

  // 카테고리별 그라데이션 클래스
  const getCategoryGradient = () => {
    const gradientMap: Record<string, string> = {
      cosmetics: "from-pink-50 to-rose-50",
      clothing: "from-blue-50 to-indigo-50",
      adult: "from-purple-50 to-violet-50",
      food: "from-orange-50 to-red-50",
    };
    return gradientMap[name?.toLowerCase() || ""] || "from-muted/50 to-muted/30";
  };

  return (
    <div className="min-h-full bg-background">
      {/* 헤더 + 배너 */}
      <CategoryHeader
        categoryPath={`/category/${name}`}
        icon={null}
        defaultTitle={categoryInfo?.name || name || ""}
        defaultDescription={
          categoryInfo?.isAdult 
            ? "성인 인증이 완료되었습니다."
            : `다양한 ${categoryInfo?.name || name} 상품을 만나보세요`
        }
        gradientClass={getCategoryGradient()}
        showBackButton={true}
      />

      {/* 중분류 칩 네비게이션 - DB에서 가져온 데이터 사용 */}
      {name && subcategories.length > 0 && (
        <ChipNavigation 
          categorySlug={name}
          subcategories={subcategories}
          currentSubcategory={subcategory}
        />
      )}

      {/* 정렬 필터 섹션 */}
      <CategorySortFilter
        totalCount={filteredProducts.length}
        currentSort={sortOption}
        onSortChange={(sort) => {
          setSortOption(sort);
          setCurrentPage(1);
        }}
      />

      {/* Products Grid - 2컬럼 강제 적용 (모든 해상도) */}
      <div className="px-4 pb-4">
        {productsLoading ? (
          <div className="force-two-column-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse min-w-0">
                <div className="aspect-square bg-muted rounded-2xl mb-3" />
                <div className="space-y-2 px-1">
                  <div className="h-3 bg-muted rounded w-1/3" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-5 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : paginatedProducts.length > 0 ? (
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
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <PackageSearch className="w-10 h-10 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">
              등록된 상품이 없습니다
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              준비 중인 카테고리입니다. 곧 상품이 등록됩니다!
            </p>
            <Button onClick={() => navigate("/")} className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              홈으로 돌아가기
            </Button>
          </div>
        )}
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="px-4 pb-20">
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

export default Category;