import { ShoppingCart, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";

interface FloatingPurchaseBarProps {
  onAddToCart: () => void;
  onPurchase: () => void;
  isGroupBuy?: boolean;
}

const FloatingPurchaseBar = ({ onAddToCart, onPurchase, isGroupBuy = false }: FloatingPurchaseBarProps) => {
  const { isNavVisible } = useNavVisibility();
  
  // BottomNav height is 56px
  const bottomOffset = isNavVisible ? 56 : 0;

  return (
    <div 
      className="absolute left-0 right-0 bg-background border-t border-border p-3 z-[55] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] transition-all duration-300 ease-out"
      style={{ bottom: `${bottomOffset}px` }}
    >
      <div className="flex gap-3">
        <Button 
          variant="outline" 
          size="lg" 
          className="h-11 px-5 gap-2" 
          onClick={onAddToCart}
        >
          <ShoppingCart className="w-4 h-4" />
          장바구니
        </Button>
        {isGroupBuy ? (
          <Button 
            size="lg" 
            className="flex-1 h-11 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 font-bold gap-2" 
            onClick={onPurchase}
          >
            <Flame className="w-4 h-4" />
            공구 참여하기
          </Button>
        ) : (
          <Button 
            size="lg" 
            className="flex-1 h-11 bg-red-500 hover:bg-red-600 font-bold" 
            onClick={onPurchase}
          >
            구매하기
          </Button>
        )}
      </div>
    </div>
  );
};

export default FloatingPurchaseBar;
