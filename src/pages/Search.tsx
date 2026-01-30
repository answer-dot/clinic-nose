import { useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import { useNavigate } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { SearchResultsJsonLd, BreadcrumbJsonLd } from "@/components/SEO/JsonLd";
import { useSiteSettings } from "@/hooks/useSiteSettings";

type Product = {
  id: string;
  image: string;
  brand: string;
  name: string;
  originalPrice: number;
  salePrice: number;
  discount: number;
  reviews: number;
  badge: string;
  tags: string[];
  isAdult: boolean;
};

// 랜덤 추천 상품 컴포넌트
const NoResultsWithRecommendations = ({ products }: { products: Product[] }) => {
  const { containerRef, handleMouseDown } = useDragScroll();
  
  // 랜덤으로 4개 상품 추출 (useMemo로 리렌더링 시 고정)
  const recommendedProducts = useMemo(() => {
    const shuffled = [...products].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4);
  }, [products]);

  return (
    <div className="pb-24">
      {/* 검색 결과 없음 메시지 */}
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Sparkles className="w-8 h-8 text-muted-foreground" />
        </div>
        <p className="text-lg font-medium text-foreground mb-2">
          검색 결과가 없습니다
        </p>
        <p className="text-sm text-muted-foreground">
          다른 검색어로 다시 시도해보세요
        </p>
      </div>

      {/* 추천 상품 섹션 - 수동 슬라이드 */}
      {recommendedProducts.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-4 px-1">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">이런 상품은 어떠세요?</h2>
          </div>
          
          <div 
            ref={containerRef}
            onMouseDown={handleMouseDown}
            className="flex gap-3 overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing pb-2 -mx-4 px-4"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {recommendedProducts.map((product) => (
              <div key={product.id} className="flex-shrink-0 w-[160px]">
                <ProductCard
                  id={product.id}
                  image={product.image}
                  name={product.name}
                  description={product.brand}
                  originalPrice={product.originalPrice}
                  salePrice={product.salePrice}
                  discount={product.discount}
                  badge={product.badge}
                  brand={product.brand}
                  isAdult={product.isAdult}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const Search = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const { data: dbProducts, isLoading } = useProducts();
  const { data: settings } = useSiteSettings();
  const siteName = settings?.site_name || "JP직구";

  // DB 상품을 검색 가능한 형태로 변환
  const allProducts: Product[] = useMemo(() => {
    return (dbProducts || []).map(p => ({
      id: p.id,
      image: p.image_url || "/placeholder.svg",
      brand: p.brand || "",
      name: p.name,
      originalPrice: p.original_price || 0,
      salePrice: p.sale_price || p.price || 0,
      discount: p.discount || 0,
      reviews: p.reviews || 0,
      badge: p.badge || "",
      tags: p.tags || [],
      isAdult: p.is_adult || false,
    }));
  }, [dbProducts]);

  const filteredProducts = useMemo(() => {
    if (!query) return allProducts;
    
    const lowerQuery = query.toLowerCase();
    
    // 태그 매칭 상품 우선, 그 다음 이름/브랜드 매칭
    const tagMatched: Product[] = [];
    const textMatched: Product[] = [];
    
    allProducts.forEach((product) => {
      // 태그 정확히 매칭 (우선순위 높음)
      const hasTagMatch = product.tags?.some(
        (tag: string) => tag.toLowerCase() === lowerQuery
      );
      
      // 이름 또는 브랜드에 포함
      const hasTextMatch = 
        product.name.toLowerCase().includes(lowerQuery) ||
        product.brand.toLowerCase().includes(lowerQuery);
      
      if (hasTagMatch) {
        tagMatched.push(product);
      } else if (hasTextMatch) {
        textMatched.push(product);
      }
    });
    
    // 태그 매칭 상품을 먼저 표시
    return [...tagMatched, ...textMatched];
  }, [query, allProducts]);

  // SEO: 성인 상품 포함 여부 체크
  const hasAdultProducts = useMemo(() => {
    return filteredProducts.some(p => p.isAdult);
  }, [filteredProducts]);

  // SEO: 동적 메타 태그 설정 - 성인 상품 포함 시 친절한 안내 문구 추가
  const seoDescription = useMemo(() => {
    const baseDesc = query 
      ? `${siteName}에서 '${query}' 검색 결과를 확인하세요. 일본 정품 직구 상품을 최저가로 만나보세요.`
      : `${siteName} 상품 검색 - 일본 정품 해외직구 쇼핑몰`;
    
    // 성인 상품 포함 시 SEO 친화적 안내 문구 추가
    if (hasAdultProducts && query) {
      return `${baseDesc} 일부 주류/성인 전문 직구 상품은 성인 인증 후 상세 스펙 확인이 가능합니다.`;
    }
    return baseDesc;
  }, [query, siteName, hasAdultProducts]);

  useDocumentMeta({
    title: query ? `${query} 검색 결과` : "상품 검색",
    description: seoDescription,
    keywords: query ? [query, "일본직구", "해외직구", siteName] : undefined,
    canonicalUrl: `${window.location.origin}/search${query ? `?q=${encodeURIComponent(query)}` : ""}`,
  });

  // SEO용 브레드크럼 데이터
  const breadcrumbItems = [
    { name: "홈", url: window.location.origin },
    { name: query ? `'${query}' 검색 결과` : "검색", url: window.location.href },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* SEO: JSON-LD 구조화 데이터 */}
      {query && (
        <>
          <SearchResultsJsonLd
            query={query}
            resultCount={filteredProducts.length}
            url={window.location.href}
          />
          <BreadcrumbJsonLd items={breadcrumbItems} />
        </>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-muted rounded-full transition-colors"
            aria-label="홈으로 돌아가기"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex-1">
            {/* SEO: 시맨틱 헤더 태그 */}
            <h1 className="text-lg font-semibold text-foreground">
              '{query}' 검색 결과
            </h1>
            <p className="text-xs text-muted-foreground">
              {isLoading ? "검색 중..." : `${filteredProducts.length}개의 상품`}
            </p>
          </div>
        </div>
      </header>

      {/* Results Grid */}
      <main className="p-4" role="main" aria-label="검색 결과">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image}
                name={product.name}
                description={product.brand}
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
          <NoResultsWithRecommendations products={allProducts} />
        )}
      </main>
    </div>
  );
};

export default Search;
