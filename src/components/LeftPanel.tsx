import { useState } from "react";
import { Search, Flame, Sparkles } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useTopKeywords } from "@/hooks/useKeywords";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { PopularKeywordsJsonLd } from "@/components/SEO/JsonLd";

const LeftPanel = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const { data: keywords, isLoading } = useTopKeywords(10);
  const { data: settings } = useSiteSettings();

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleKeywordClick = (keyword: string, keywordValue: string) => {
    // keywordValue는 실제 검색에 사용되는 값 (keyword 필드)
    navigate(`/search?q=${encodeURIComponent(keywordValue || keyword)}`);
  };

  // SEO용 인기 키워드 JSON-LD 데이터 생성
  const keywordListItems = keywords?.map((item, index) => ({
    name: item.name || item.keyword,
    url: `${window.location.origin}/search?q=${encodeURIComponent(item.keyword)}`,
    position: index + 1,
  })) || [];

  return (
    <div className="h-full flex items-center justify-end bg-card overflow-hidden">
      {/* Content Container - Right Aligned to touch Right Panel */}
      <div className="w-full max-w-[340px] pr-8 space-y-6 mx-[20px] py-[10px] my-[10px] px-[10px]">
        {/* Logo */}
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            <span className="text-primary">{(settings?.site_name || "JP직구").slice(0, 2)}</span>{(settings?.site_name || "JP직구").slice(2)}
          </h1>
          <p className="text-muted-foreground text-xs mt-1">
            {settings?.site_slogan || "일본 정품 해외직구 No.1"}
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative px-0 mx-0">
          <input
            type="text"
            placeholder="검색어를 입력해주세요"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full py-3.5 pr-14 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm px-[15px]"
          />
          <button
            onClick={handleSearch}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-2 bg-primary rounded-md text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* SEO: 인기 키워드 구조화 데이터 */}
        {keywords && keywords.length > 0 && (
          <PopularKeywordsJsonLd
            name="인기 검색 키워드"
            items={keywordListItems}
          />
        )}

        {/* Trending Keywords - SEO: 시맨틱 마크업 적용 */}
        <nav aria-label="인기 검색 키워드" className="space-y-3">
          {/* SEO: h3 태그 사용 */}
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            실시간 인기 키워드
            <span className="text-[10px] text-muted-foreground font-normal">
              최근 24시간
            </span>
          </h3>

          {isLoading ? (
            <div className="text-sm text-muted-foreground">로딩 중...</div>
          ) : (
            <ol className="grid grid-cols-2 gap-x-6 gap-y-0.5" aria-label="인기 키워드 순위">
              {/* Left Column: 1-5 */}
              <li className="contents">
                <ul className="space-y-0.5 list-none">
                  {keywords?.slice(0, 5).map((item, index) => (
                    <li key={item.id}>
                      {/* SEO: a 태그 사용 - 검색 엔진이 링크 구조 인식 */}
                      <Link
                        to={`/search?q=${encodeURIComponent(item.keyword)}`}
                        className="flex items-center gap-2.5 py-1.5 text-left hover:text-primary transition-colors group w-full"
                        title={`${item.name || item.keyword} 검색`}
                        aria-label={`인기 ${index + 1}위: ${item.name || item.keyword} 검색`}
                      >
                        <span
                          className={`text-xs font-bold w-4 ${
                            index < 3 ? "text-primary" : "text-muted-foreground"
                          }`}
                          aria-hidden="true"
                        >
                          {index + 1}
                        </span>
                        <span className="text-sm text-foreground group-hover:text-primary truncate flex-1">
                          {item.name || item.keyword}
                        </span>
                        {item.is_hot && (
                          <Flame className="w-3 h-3 text-red-500" aria-label="인기" />
                        )}
                        {item.is_new && !item.is_hot && (
                          <Sparkles className="w-3 h-3 text-blue-500" aria-label="신규" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>

              {/* Right Column: 6-10 */}
              <li className="contents">
                <ul className="space-y-0.5 list-none">
                  {keywords?.slice(5, 10).map((item, index) => (
                    <li key={item.id}>
                      {/* SEO: a 태그 사용 */}
                      <Link
                        to={`/search?q=${encodeURIComponent(item.keyword)}`}
                        className="flex items-center gap-2.5 py-1.5 text-left hover:text-primary transition-colors group w-full"
                        title={`${item.name || item.keyword} 검색`}
                        aria-label={`인기 ${index + 6}위: ${item.name || item.keyword} 검색`}
                      >
                        <span className="text-xs font-bold w-4 text-muted-foreground" aria-hidden="true">
                          {index + 6}
                        </span>
                        <span className="text-sm text-foreground group-hover:text-primary truncate flex-1">
                          {item.name || item.keyword}
                        </span>
                        {item.is_hot && (
                          <Flame className="w-3 h-3 text-red-500" aria-label="인기" />
                        )}
                        {item.is_new && !item.is_hot && (
                          <span className="text-[9px] text-primary font-bold" aria-label="신규">
                            NEW
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            </ol>
          )}
        </nav>

        {/* Trust Badges */}
        <div className="space-y-2 pt-4 border-t border-border">
          <div className="flex flex-col gap-1.5 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="text-primary">✓</span> 100% 정품 보장
            </span>
            <span className="flex items-center gap-2">
              <span className="text-primary">✓</span> 빠른 배송
            </span>
            <span className="flex items-center gap-2">
              <span className="text-primary">✓</span> 24시간 상담
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeftPanel;
