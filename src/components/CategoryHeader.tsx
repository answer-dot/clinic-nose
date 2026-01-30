import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";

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

interface CategoryHeaderProps {
  categoryPath: string;
  icon?: React.ReactNode;
  defaultTitle: string;
  defaultDescription: string;
  gradientClass?: string;
  showBackButton?: boolean;
}

const CategoryHeader = ({
  categoryPath,
  icon,
  defaultTitle,
  defaultDescription,
  gradientClass = "from-muted/50 to-muted/30",
  showBackButton = true,
}: CategoryHeaderProps) => {
  const navigate = useNavigate();
  const { data: categories } = useCategories();
  
  // Find the category that matches the path
  const category = categories?.find(
    (c) => c.path === categoryPath || c.path === `/category/${categoryPath}`
  );

  const title = category?.name || defaultTitle;
  const description = category?.description || defaultDescription;
  
  // 카테고리 이름에서 기본 배너 찾기
  const categoryName = categoryPath.replace('/category/', '').toLowerCase();
  const defaultBanner = CATEGORY_BANNER_MAP[categoryName] || CATEGORY_BANNER_MAP[title.toLowerCase()] || null;
  
  // DB에 등록된 이미지 우선, 없으면 기본 배너 사용
  const bannerImage = category?.image_url || defaultBanner;

  return (
    <div className="bg-background">
      {/* 상단 헤더 - 중앙 타이틀 + 왼쪽 뒤로가기 */}
      <div className="sticky top-0 z-50 bg-background border-b border-border">
        <div className="relative flex items-center justify-center h-12">
          {showBackButton && (
            <button
              onClick={() => navigate(-1)}
              className="absolute left-3 w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-muted"
              aria-label="뒤로가기"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
          )}
          <h1 className="text-base font-semibold text-foreground">
            {title}
          </h1>
        </div>
      </div>

      {/* 배너 - 둥근 박스 형태 */}
      <div className="px-4 pt-4">
        <div className="relative h-[100px] md:h-[120px] rounded-2xl overflow-hidden">
          {bannerImage ? (
            <>
              <img 
                src={bannerImage} 
                alt={title}
                className="absolute inset-0 w-full h-full object-cover"
              />
              {/* 어두운 오버레이 */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/30" />
            </>
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-r ${gradientClass}`} />
          )}
          
          {/* 배너 콘텐츠 */}
          <div className="relative h-full flex flex-col justify-center p-5">
            <p className={`text-sm leading-relaxed ${bannerImage ? 'text-white/90' : 'text-muted-foreground'}`}>
              {description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryHeader;