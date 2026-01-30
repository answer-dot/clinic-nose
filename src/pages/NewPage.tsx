import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Home, PackageSearch } from "lucide-react";
import CategoryHeader from "@/components/CategoryHeader";
import ProductCard from "@/components/ProductCard";
import ProductPagination from "@/components/ProductPagination";

const ITEMS_PER_PAGE = 10;

const NewPage = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const { data: dbProducts, isLoading } = useProducts();

  // NEW 섹션: is_new 플래그가 true인 상품만 표시 (수동 관리)
  const newProducts = useMemo(() => {
    if (!dbProducts) return [];
    
    return dbProducts
      .filter((p) => p.is_new === true) // 어드민에서 수동으로 설정한 상품만
      .map((p) => ({
        id: p.id,
        image: p.image_url || "/placeholder.svg",
        brand: p.brand || "",
        category: p.category || "",
        name: p.name,
        originalPrice: p.original_price || 0,
        salePrice: p.sale_price,
        discount: p.discount || 0,
        reviews: p.reviews || 0,
        isAdult: p.is_adult || false,
        description: p.description || p.brand || "",
      }));
  }, [dbProducts]);

  // 페이지네이션
  const totalPages = Math.ceil(newProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = newProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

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
        <div className="p-4 grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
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
      {/* 2단 서브 헤더 - 비주얼 배너 */}
      <CategoryHeader
        categoryPath="/category/new"
        icon={null}
        defaultTitle="NEW"
        defaultDescription="사장님이 직접 선정한 신상품"
        gradientClass="from-emerald-50 to-teal-50"
        showBackButton={true}
      />

      {/* 갤러리 그리드 - 뱃지 없음 */}
      <div className="p-4 grid grid-cols-2 gap-4">
        {paginatedProducts.length > 0 ? (
          paginatedProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              image={product.image}
              name={product.name}
              description={product.brand}
              originalPrice={product.originalPrice}
              salePrice={product.salePrice}
              discount={product.discount}
              brand={product.brand}
              isAdult={product.isAdult}
            />
          ))
        ) : (
          <div className="col-span-2 flex flex-col items-center justify-center py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <PackageSearch className="w-10 h-10 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">
              등록된 신상품이 없습니다
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              어드민에서 상품의 'NEW 노출' 옵션을 활성화해주세요.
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
        <ProductPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
};

export default NewPage;
