import { useState, useEffect } from "react";
import { ArrowLeft, Search, X, Clock, Flame } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import { useTopKeywords, useRandomKeywords } from "@/hooks/useKeywords";
import { useRecentProducts } from "@/hooks/useRecentProducts";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchOverlay = ({ isOpen, onClose }: SearchOverlayProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const navigate = useNavigate();
  const { containerRef, handleMouseDown } = useDragScroll();
  const { data: keywords, isLoading } = useTopKeywords(10);
  const { data: recommendedKeywords, isLoading: isLoadingRecommended } = useRandomKeywords(6);
  const { recentProducts } = useRecentProducts();

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 200);
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      handleClose();
    }
  };

  const handleKeywordClick = (keyword: string) => {
    navigate(`/search?q=${encodeURIComponent(keyword)}`);
    handleClose();
  };

  const handleProductClick = (productId: string) => {
    navigate(`/product/${productId}`);
    handleClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className={`fixed inset-0 lg:absolute z-[100] bg-white flex flex-col transition-all duration-300 ease-out ${
        isVisible 
          ? "opacity-100 translate-y-0" 
          : "opacity-0 translate-y-4"
      }`}
    >
      {/* Top Search Bar */}
      <div className="flex items-center gap-2 p-3 border-b border-border bg-white shrink-0">
        <button
          onClick={handleClose}
          className="p-2 hover:bg-muted rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="검색어를 입력해주세요"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="w-full py-2.5 px-4 pr-10 rounded-lg border border-border bg-muted/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          onClick={handleSearch}
          className="px-4 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          검색
        </button>
      </div>

      {/* Content - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-white">
        {/* Recommended Keywords - DB 연동 랜덤 */}
        <section>
          <h3 className="text-sm font-semibold text-foreground mb-3">
            추천 검색어
          </h3>
          {isLoadingRecommended ? (
            <div className="text-sm text-muted-foreground">로딩 중...</div>
          ) : recommendedKeywords && recommendedKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {recommendedKeywords.map((keyword) => (
                <button
                  key={keyword.id}
                  onClick={() => handleKeywordClick(keyword.name || keyword.keyword)}
                  className="px-3 py-1.5 bg-muted rounded-full text-sm text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  {keyword.name || keyword.keyword}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">추천 검색어가 없습니다</div>
          )}
        </section>

        {/* Recently Viewed Products - 실시간 반영 */}
        {recentProducts.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">
                최근 본 상품
              </h3>
            </div>
            <div 
              ref={containerRef}
              onMouseDown={handleMouseDown}
              className="flex gap-3 overflow-x-auto pb-2 select-none">
              {recentProducts.slice(0, 10).map((product) => (
                <div
                  key={product.id}
                  onClick={() => handleProductClick(product.id)}
                  className="flex-shrink-0 w-20 cursor-pointer group"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-50 mb-1">
                    <img
                      src={product.image_url || "/placeholder.svg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                    {product.name}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trending Keywords from Database */}
        <section>
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            인기 검색어
            <span className="text-[10px] text-muted-foreground font-normal">
              실시간
            </span>
          </h3>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">로딩 중...</div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
              {/* Left Column: 1-5 */}
              <div className="space-y-0.5">
                {keywords?.slice(0, 5).map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleKeywordClick(item.name)}
                    className="flex items-center gap-3 py-2 text-left hover:text-primary transition-colors group w-full"
                  >
                    <span
                      className={`text-sm font-bold w-5 ${
                        index < 3 ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="text-sm text-foreground group-hover:text-primary truncate flex-1">
                      {item.name}
                    </span>
                    {item.is_hot && (
                      <Flame className="w-3 h-3 text-red-500" />
                    )}
                    {item.is_new && !item.is_hot && (
                      <span className="text-[9px] text-primary font-bold">
                        NEW
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Right Column: 6-10 */}
              <div className="space-y-0.5">
                {keywords?.slice(5, 10).map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleKeywordClick(item.name)}
                    className="flex items-center gap-3 py-2 text-left hover:text-primary transition-colors group w-full"
                  >
                    <span className="text-sm font-bold w-5 text-muted-foreground">
                      {index + 6}
                    </span>
                    <span className="text-sm text-foreground group-hover:text-primary truncate flex-1">
                      {item.name}
                    </span>
                    {item.is_hot && (
                      <Flame className="w-3 h-3 text-red-500" />
                    )}
                    {item.is_new && !item.is_hot && (
                      <span className="text-[9px] text-primary font-bold">
                        NEW
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default SearchOverlay;
