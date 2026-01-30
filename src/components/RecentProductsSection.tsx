import { useNavigate } from "react-router-dom";
import { Clock, Trash2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRecentProducts } from "@/hooks/useRecentProducts";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import ProductCard from "@/components/ProductCard";

const RecentProductsSection = () => {
  const navigate = useNavigate();
  const { recentProducts, clearRecentProducts } = useRecentProducts();

  if (recentProducts.length === 0) {
    return (
      <section className="px-4 py-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-primary" />
          <h2 className="font-bold text-foreground">최근 본 상품</h2>
        </div>
        <div className="py-8 text-center bg-muted/30 rounded-xl border border-dashed border-border">
          <Clock className="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">최근 본 상품이 없습니다</p>
          <p className="text-xs text-muted-foreground/70 mt-1">
            상품을 둘러보고 여기서 다시 확인하세요
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-4"
            onClick={() => navigate("/")}
          >
            쇼핑하러 가기
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-6">
      <div className="flex items-center justify-between px-4 mb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <h2 className="font-bold text-foreground">최근 본 상품</h2>
          <span className="text-xs text-muted-foreground">({recentProducts.length})</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground hover:text-destructive gap-1 h-8"
          onClick={clearRecentProducts}
        >
          <Trash2 className="w-3.5 h-3.5" />
          전체 삭제
        </Button>
      </div>

      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-3 px-4 pb-2">
          {recentProducts.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-32">
              <ProductCard
                id={product.id}
                image={product.image_url || "/placeholder.svg"}
                name={product.name}
                description={product.brand || ""}
                originalPrice={product.original_price || 0}
                salePrice={product.sale_price}
                discount={product.discount || 0}
                brand={product.brand || ""}
                isAdult={product.is_adult || false}
              />
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <div className="px-4 mt-3">
        <Button
          variant="outline"
          className="w-full h-10 text-sm gap-1"
          onClick={() => navigate("/")}
        >
          더 많은 상품 보기
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </section>
  );
};

export default RecentProductsSection;