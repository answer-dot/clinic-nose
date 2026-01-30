import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { useDragScroll } from "@/hooks/use-drag-scroll";

const MAX_BEST_ITEMS = 10;

const BestCarousel = () => {
  const { containerRef, handleMouseDown, isDragging } = useDragScroll();
  const { data: dbProducts, isLoading } = useProducts();

  // TOP 10 로직: 클릭순(view_count) > 구매순(reviews) > 랜덤
  const topProducts = useMemo(() => {
    if (!dbProducts || dbProducts.length === 0) return [];
    
    // 성인 상품 제외
    const nonAdultProducts = dbProducts.filter(p => !p.is_adult);
    
    // view_count와 reviews가 모두 0인지 확인
    const hasViewData = nonAdultProducts.some(p => (p.view_count || 0) > 0);
    const hasReviewData = nonAdultProducts.some(p => (p.reviews || 0) > 0);
    
    let sortedProducts = [...nonAdultProducts];
    
    if (hasViewData) {
      // 클릭순 정렬
      sortedProducts.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    } else if (hasReviewData) {
      // 구매/리뷰순 정렬
      sortedProducts.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
    } else {
      // 데이터가 없으면 랜덤 정렬
      sortedProducts.sort(() => Math.random() - 0.5);
    }
    
    return sortedProducts
      .slice(0, MAX_BEST_ITEMS)
      .map((p) => ({
        id: p.id,
        image: p.image_url || "/placeholder.svg",
        name: p.name,
        brand: p.brand || "",
        originalPrice: p.original_price || 0,
        salePrice: p.sale_price,
        discount: p.discount || 0,
      }));
  }, [dbProducts]);

  if (isLoading) {
    return (
      <section className="py-10 bg-secondary/50">
        <div className="flex items-center gap-2 mb-6 px-5">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h3 className="text-lg font-bold">TOP 10</h3>
        </div>
        <div className="flex gap-3 overflow-hidden px-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex-shrink-0 w-36 animate-pulse">
              <div className="aspect-square bg-muted rounded-2xl" />
              <div className="mt-2 space-y-1">
                <div className="h-3 bg-muted rounded w-2/3" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (topProducts.length === 0) return null;

  return (
    <section className="py-10 bg-secondary/50">
      {/* Header - 뱃지 제거, 별도 페이지 없음 */}
      <div className="flex items-center mb-6 px-5">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h3 className="text-lg font-bold text-foreground">TOP 10</h3>
        </div>
      </div>

      {/* Horizontal Carousel - 뱃지 완전 제거 */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 select-none pl-5 pr-0"
        style={{ scrollBehavior: 'smooth' }}
      >
        {topProducts.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            onClick={(e) => isDragging && e.preventDefault()}
            className="flex-shrink-0 w-36 group"
          >
            {/* 이미지 컨테이너 - 뱃지 없음 */}
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                draggable={false}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = "/placeholder.svg";
                }}
              />
            </div>

            {/* 상품 정보 - 뱃지 완전 제거 */}
            <div className="mt-2 px-1">
              <p className="text-xs text-muted-foreground truncate">{product.brand}</p>
              <p className="text-sm font-medium text-foreground truncate leading-tight mt-0.5">
                {product.name}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {product.discount > 0 && (
                  <span className="text-sm font-bold text-red-500">{product.discount}%</span>
                )}
                <span className="text-sm font-bold text-foreground">
                  {(product.salePrice || product.originalPrice).toLocaleString()}원
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default BestCarousel;
