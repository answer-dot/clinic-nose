import { Link } from "react-router-dom";
import { Sparkles, Candy, BookOpen, ShoppingBag, Heart, Pill, Gift, Utensils, Star, Tag, Flame, Calendar, AlertTriangle, Users } from "lucide-react";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import { useHierarchicalCategories } from "@/hooks/useCategories";
import { useAdultCategoryVerification, isAdultCategoryName } from "@/hooks/useAdultCategoryVerification";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Default icons mapping for categories based on common patterns
const getIconForCategory = (path: string, name: string) => {
  const lowerPath = path.toLowerCase();
  const lowerName = name.toLowerCase();
  
  if (lowerPath.includes('best') || lowerName.includes('best')) return { icon: Flame, color: "bg-orange-50 text-orange-500" };
  if (lowerPath.includes('new') || lowerName.includes('new')) return { icon: Star, color: "bg-blue-50 text-blue-500" };
  // 식품 카테고리 통합 (food, 푸드, 식품 모두 동일)
  if (lowerPath.includes('food') || lowerName.includes('food') || lowerName.includes('푸드') || lowerName.includes('음식') || lowerName.includes('식품')) return { icon: Utensils, color: "bg-teal-50 text-teal-500" };
  if (lowerPath.includes('event') || lowerName.includes('event') || lowerName.includes('이벤트') || lowerName.includes('기획전')) return { icon: Calendar, color: "bg-purple-50 text-purple-500" };
  if (lowerPath.includes('group') || lowerName.includes('공동구매') || lowerName.includes('공구')) return { icon: Users, color: "bg-green-50 text-green-600" };
  if (lowerPath.includes('cosmetic') || lowerName.includes('화장품')) return { icon: Sparkles, color: "bg-japan-sakura text-primary" };
  if (lowerPath.includes('snack') || lowerName.includes('과자') || lowerName.includes('스낵')) return { icon: Candy, color: "bg-amber-50 text-amber-500" };
  if (lowerPath.includes('stationery') || lowerName.includes('문구')) return { icon: BookOpen, color: "bg-blue-50 text-blue-500" };
  if (lowerPath.includes('fashion') || lowerPath.includes('clothing') || lowerName.includes('패션') || lowerName.includes('의류')) return { icon: ShoppingBag, color: "bg-violet-50 text-violet-500" };
  if (lowerPath.includes('health') || lowerName.includes('건강')) return { icon: Heart, color: "bg-rose-50 text-rose-500" };
  if (lowerPath.includes('medicine') || lowerName.includes('의약품')) return { icon: Pill, color: "bg-green-50 text-green-500" };
  if (lowerPath.includes('gift') || lowerName.includes('선물')) return { icon: Gift, color: "bg-orange-50 text-orange-500" };
  if (lowerPath.includes('adult') || lowerName.includes('성인')) return { icon: AlertTriangle, color: "bg-red-50 text-red-500" };
  
  // Default
  return { icon: Tag, color: "bg-gray-50 text-gray-500" };
};

// FOOD/푸드 중복 필터링 함수 - '식품'만 표시
const filterDuplicateFoodCategories = (categories: any[]) => {
  return categories.filter(category => {
    const name = category.name.toLowerCase();
    // 'food'나 '푸드'는 제외, '식품'만 표시
    return name !== 'food' && name !== '푸드';
  });
};

// 공동구매 고정 카테고리
const groupBuyCategory = {
  id: "group-buy-fixed",
  name: "공동구매",
  path: "/group-buy",
  icon_url: null,
  tagline: "함께 사면 더 싸다!",
};

const CategoryMenu = () => {
  const { containerRef, handleMouseDown } = useDragScroll();
  const { data: categories, isLoading } = useHierarchicalCategories();
  const { isVerified: isAdultVerified } = useAdultCategoryVerification();

  if (isLoading) {
    return (
      <div className="py-2 px-[20px] pr-0">
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 min-w-[56px]">
              <Skeleton className="w-12 h-12 rounded-full" />
              <Skeleton className="w-10 h-3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="py-2 px-[20px] pr-0">
      {/* Main Category Row - 대분류만 표시, 클릭 시 바로 이동 */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 select-none"
      >
        {/* 기존 카테고리들 - FOOD/푸드 중복 제거, 이벤트 제외 */}
        {filterDuplicateFoodCategories(categories || [])
          .filter(category => {
            // 이벤트 카테고리는 별도로 뒤에 배치
            const lowerName = category.name.toLowerCase();
            return !lowerName.includes('이벤트') && !lowerName.includes('event');
          })
          .map((category) => {
            const { icon: IconComponent, color } = getIconForCategory(category.path, category.name);
            const isAdult = isAdultCategoryName(category.name);
            
            return (
              <Link
                key={category.id}
                to={category.path}
                className="flex flex-col items-center gap-1.5 min-w-[56px]"
              >
                <div className="relative">
                  <div
                    className={cn(
                      `w-12 h-12 rounded-full ${color} flex items-center justify-center transition-transform hover:scale-110`
                    )}
                  >
                    {category.icon_url ? (
                      <img 
                        src={category.icon_url} 
                        alt={category.name} 
                        className="w-6 h-6 object-contain"
                      />
                    ) : (
                      <IconComponent className="w-5 h-5" />
                    )}
                  </div>
                  {/* 19+ Badge for adult category */}
                  {isAdult && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-sm">
                      19
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  {category.name}
                </span>
              </Link>
            );
          })}

        {/* 공동구매 고정 탭 - 이벤트 앞에 배치 */}
        <Link
          to={groupBuyCategory.path}
          className="flex flex-col items-center gap-1.5 min-w-[56px]"
        >
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center transition-transform hover:scale-110 ring-2 ring-green-200">
              <Users className="w-5 h-5" />
            </div>
            {/* 함께구매 뱃지 */}
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
              <span className="text-white text-[8px] font-bold">!</span>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-green-600">
              공동구매
            </span>
            <span className="text-[9px] text-green-500 font-medium whitespace-nowrap">
              함께 사면 싸다!
            </span>
          </div>
        </Link>

        {/* 기획전 카테고리 - 공동구매 뒤에 배치 */}
        {filterDuplicateFoodCategories(categories || [])
          .filter(category => {
            const lowerName = category.name.toLowerCase();
            return lowerName.includes('이벤트') || lowerName.includes('event') || lowerName.includes('기획전');
          })
          .map((category) => {
            const { icon: IconComponent, color } = getIconForCategory(category.path, category.name);
            
            return (
              <Link
                key={category.id}
                to={category.path}
                className="flex flex-col items-center gap-1.5 min-w-[56px]"
              >
                <div className="relative">
                  <div
                    className={cn(
                      `w-12 h-12 rounded-full ${color} flex items-center justify-center transition-transform hover:scale-110`
                    )}
                  >
                    {category.icon_url ? (
                      <img 
                        src={category.icon_url} 
                        alt={category.name} 
                        className="w-6 h-6 object-contain"
                      />
                    ) : (
                      <IconComponent className="w-5 h-5" />
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  {category.name}
                </span>
              </Link>
            );
          })}
      </div>
    </div>
  );
};

export default CategoryMenu;
