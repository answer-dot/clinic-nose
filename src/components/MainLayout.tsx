import { useRef, useState, useEffect, useCallback } from "react";
import { Outlet, useLocation } from "react-router-dom";
import LeftPanel from "@/components/LeftPanel";
import BottomNav from "@/components/BottomNav";
import FloatingPurchaseBar from "@/components/FloatingPurchaseBar";
import SearchOverlay from "@/components/SearchOverlay";
import RightPanelHeader from "@/components/RightPanelHeader";
import SlideMenu from "@/components/SlideMenu";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";
import { DrawerContainerProvider } from "@/components/ui/drawer";

interface PurchaseAction {
  onAddToCart: () => void;
  onPurchase: () => void;
  isGroupBuy?: boolean;
}

const MainLayout = () => {
  const location = useLocation();
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { setScrollContainer } = useNavVisibility();
  const [drawerContainer, setDrawerContainer] = useState<HTMLElement | null>(null);
  const [purchaseAction, setPurchaseAction] = useState<PurchaseAction | null>(null);

  // Check if current page is product detail or group buy detail
  const isProductDetailPage = location.pathname.startsWith('/product/');
  const isGroupBuyDetailPage = location.pathname.startsWith('/group-buy/') && location.pathname !== '/group-buy';
  const showPurchaseBar = isProductDetailPage || isGroupBuyDetailPage;

  // Callback to register purchase actions from ProductDetail or GroupBuyDetail
  const registerPurchaseAction = useCallback((action: PurchaseAction | null) => {
    setPurchaseAction(action);
  }, []);

  // Clear purchase action when leaving product/group-buy page
  useEffect(() => {
    if (!showPurchaseBar) {
      setPurchaseAction(null);
    }
  }, [showPurchaseBar]);

  // Register scroll container for nav visibility
  useEffect(() => {
    if (scrollContainerRef.current) {
      setScrollContainer(scrollContainerRef.current);
    }
    return () => setScrollContainer(null);
  }, [setScrollContainer]);

  // Set drawer container when right panel mounts
  useEffect(() => {
    if (rightPanelRef.current) {
      setDrawerContainer(rightPanelRef.current);
    }
  }, []);

  return (
    <div className="h-full w-full max-w-[100vw] flex justify-center bg-card overflow-hidden overflow-x-hidden">
      {/* Centered Container - Two panels side by side */}
      <div className="flex h-full w-full max-w-[850px] gap-0">
        {/* Left Panel - Fixed Branding (Desktop only) */}
        <div className="hidden lg:flex lg:w-[400px] h-full overflow-hidden flex-shrink-0 bg-card">
          <LeftPanel />
        </div>

        {/* Right Panel - Mobile App Frame */}
        <div
          ref={rightPanelRef}
          className="relative flex flex-col w-full max-w-full lg:max-w-[450px] flex-shrink-0 bg-background lg:border-x lg:border-border/30 h-full overflow-hidden lg:shadow-xl"
        >
          <DrawerContainerProvider container={drawerContainer}>
            {/* Right Panel Header */}
            <RightPanelHeader 
              onSearchClick={() => setIsSearchOpen(true)}
              onMenuClick={() => setIsMenuOpen(true)}
            />

            {/* Scroll To Top */}
            <ScrollToTop containerRef={scrollContainerRef} />

            {/* Dynamic Content - Only this area scrolls */}
            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-thin bg-muted/50">
              <div className="min-h-full flex flex-col">
                {/* Main content area with background */}
                <div className="flex-1 bg-background">
                  <Outlet context={{ onSearchClick: () => setIsSearchOpen(true), onMenuClick: () => setIsMenuOpen(true), registerPurchaseAction }} />
                  
                  {/* Spacer between content and footer - 120px+ breathing room */}
                  <div className="h-32" />
                </div>
                
                <Footer />
                
                {/* Bottom padding for BottomNav + FloatingPurchaseBar - same bg as footer */}
                <div className={`bg-muted/50 ${showPurchaseBar && purchaseAction ? "h-36" : "h-24"}`} />
              </div>
            </div>

            {/* Floating Purchase Bar - Independent from BottomNav, for product detail and group buy detail */}
            {showPurchaseBar && purchaseAction && (
              <FloatingPurchaseBar
                onAddToCart={purchaseAction.onAddToCart}
                onPurchase={purchaseAction.onPurchase}
                isGroupBuy={purchaseAction.isGroupBuy}
              />
            )}

            {/* Bottom Navigation - Inside mobile frame */}
            <BottomNav
              onSearchClick={() => setIsSearchOpen(true)}
              onMenuClick={() => setIsMenuOpen(true)}
            />

            {/* Overlays */}
            <SearchOverlay
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
            />
            <SlideMenu
              isOpen={isMenuOpen}
              onClose={() => setIsMenuOpen(false)}
            />
          </DrawerContainerProvider>
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
