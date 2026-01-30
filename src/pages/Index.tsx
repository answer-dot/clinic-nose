import HeroBanner from "@/components/HeroBanner";
import GroupBuySection from "@/components/GroupBuySection";
import DirectPurchaseSection from "@/components/DirectPurchaseSection";
import PromoSection from "@/components/PromoSection";
import BestCarousel from "@/components/BestCarousel";
import CategoryPopularProducts from "@/components/CategoryPopularProducts";
import EventSection from "@/components/EventSection";
import MidEventBanner from "@/components/MidEventBanner";
import KakaoFloatingButton from "@/components/KakaoFloatingButton";

const Index = () => {
  return (
    <>
      {/* Main Content */}
      <main>
        <HeroBanner />
        
        {/* 새로운 순서: 일본직구 → 프로모 → 카테고리별 인기상품 → 실시간베스트 → 공동구매 → 기획전배너 → 기획전 */}
        {/* 섹션 간 간격 확대: space-y-8 → space-y-10 */}
        <div className="space-y-10 md:space-y-12 py-6">
          {/* 1. 일본직구 (NEW 상품과 동일) */}
          <DirectPurchaseSection />
          
          {/* 2. 빠른배송, 100% 정품, 24시간 상담, 친절CS */}
          <PromoSection />
          
          {/* 3. 카테고리별 인기상품 */}
          <CategoryPopularProducts />
          
          {/* 4. 실시간 베스트 */}
          <BestCarousel />
          
          {/* 5. 공동구매 */}
          <GroupBuySection />
          
          {/* 6. 기획전 배너 (공동구매와 기획전 사이) */}
          <MidEventBanner />
          
          {/* 7. 기획전 */}
          <EventSection />
        </div>
      </main>
      
      {/* Floating KakaoTalk Button */}
      <KakaoFloatingButton />
    </>
  );
};

export default Index;