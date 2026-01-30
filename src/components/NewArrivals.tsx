import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import ProductCard from "@/components/ProductCard";
import product2 from "@/assets/product-2.jpg";
import product3 from "@/assets/product-3.jpg";
import product5 from "@/assets/product-5.jpg";

const newProducts = [
  {
    id: 2,
    image: product2,
    name: "우지 말차 프리미엄",
    description: "일본 직송 고급 말차",
    originalPrice: 32000,
    salePrice: 24900,
    badge: "NEW",
  },
  {
    id: 3,
    image: product3,
    name: "도쿄 스낵박스",
    description: "인기 과자 12종 세트",
    originalPrice: 39000,
    salePrice: 32900,
    badge: "당일배송",
  },
  {
    id: 5,
    image: product5,
    name: "일본 마스크팩 세트",
    description: "고보습 시트 마스크 10매",
    originalPrice: 25000,
    salePrice: 19900,
    badge: "한정수량",
  },
];

const NewArrivals = () => {
  const { containerRef, handleMouseDown } = useDragScroll();

  return (
    <section className="py-6 px-0">
      <div className="flex items-center justify-between mb-4 px-[20px]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-foreground">신상품</h3>
        </div>
        <Link to="/category/new" className="text-xs text-muted-foreground hover:text-primary transition-colors">
          전체보기 →
        </Link>
      </div>

      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 px-[20px] select-none"
      >
        {newProducts.map((product) => (
          <div key={product.id} className="flex-shrink-0 w-[160px]">
            <ProductCard
              id={product.id}
              image={product.image}
              name={product.name}
              description={product.description}
              originalPrice={product.originalPrice}
              salePrice={product.salePrice}
              badge={product.badge}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default NewArrivals;