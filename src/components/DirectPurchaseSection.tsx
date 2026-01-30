import { Link } from "react-router-dom";
import { Plane, ArrowRight } from "lucide-react";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { Skeleton } from "@/components/ui/skeleton";

const DirectPurchaseSection = () => {
  const { containerRef, isDragging, handleMouseDown } = useDragScroll();
  const { data: products, isLoading } = useProducts();

  // NEW 상품: is_new 플래그가 true인 상품만 표시 (수동 관리)
  const newProducts = products
    ?.filter((p) => p.is_new === true)
    .slice(0, 10) || [];

  if (isLoading) {
    return (
      <section className="py-6 pr-0 px-0">
        <div className="flex items-center justify-between mb-6 px-[20px]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Plane className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">일본 직구</h3>
              <p className="text-xs text-muted-foreground">일본에서 직접 배송!</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3 overflow-hidden px-[20px]">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="flex-shrink-0 w-[160px] h-[220px] rounded-lg" />
          ))}
        </div>
      </section>
    );
  }

  // 신상품이 없으면 섹션 숨김
  if (newProducts.length === 0) {
    return null;
  }

  return (
    <section className="py-6 pr-0 px-0">
      <div className="flex items-center justify-between mb-6 px-[20px]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <Plane className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">일본 직구</h3>
            <p className="text-xs text-muted-foreground">일본에서 직접 배송!</p>
          </div>
        </div>
        <Link 
          to="/category/new" 
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          더보기 <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className={`flex gap-3 overflow-x-auto scrollbar-hide pb-2 pl-[20px] pr-0 select-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {newProducts.map((product) => (
          <div key={product.id} className="flex-shrink-0 w-[160px]">
            <ProductCard
              id={product.id}
              image={product.image_url || "/placeholder.svg"}
              name={product.name}
              description={product.description || ""}
              originalPrice={product.original_price || product.sale_price}
              salePrice={product.sale_price}
              isAdult={product.is_adult || false}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default DirectPurchaseSection;
