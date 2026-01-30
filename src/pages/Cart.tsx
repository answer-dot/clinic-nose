import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Trash2, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";

const Cart = () => {
  const navigate = useNavigate();
  const { items, removeFromCart, updateQuantity, totalPrice, clearCart } = useCart();
  const { isNavVisible } = useNavVisibility();

  const formatPrice = (price: number) => {
    return price.toLocaleString() + "원";
  };

  if (items.length === 0) {
    return (
      <div className="min-h-full bg-background">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
          <div className="px-4 py-3 flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">장바구니</h1>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <ShoppingCart className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">장바구니가 비어있습니다</p>
          <p className="text-sm text-muted-foreground mb-4">마음에 드는 상품을 담아보세요!</p>
          <Button onClick={() => navigate("/")}>쇼핑하러 가기</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">장바구니 ({items.length})</h1>
          </div>
          <button
            onClick={clearCart}
            className="text-sm text-muted-foreground hover:text-destructive transition-colors"
          >
            전체 삭제
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex gap-4 p-4 bg-card rounded-lg border border-border"
          >
            <img
              src={item.image}
              alt={item.name}
              className="w-20 h-20 object-cover rounded-md"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-foreground text-sm truncate">{item.name}</h3>
              <p className="text-primary font-bold mt-1">{formatPrice(item.price)}</p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-muted hover:bg-muted/80 transition-colors"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-muted hover:bg-muted/80 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
            <button
              onClick={() => removeFromCart(item.id)}
              className="text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
        
        {/* 7-day retention notice */}
        <div className="mt-4 p-3 bg-muted/50 rounded-lg border border-border">
          <p className="text-xs text-muted-foreground text-center">
            ⏰ 장바구니에 담긴 상품은 <span className="font-medium text-foreground">7일 동안 보관</span>되며, 이후에는 자동으로 삭제됩니다.
          </p>
        </div>
      </main>

      {/* Scroll-responsive Bottom Order Bar - Synced with BottomNav */}
      <div 
        className={`absolute bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border p-4 z-[55] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] transition-all duration-300 ease-out ${
          isNavVisible ? 'translate-y-[-56px]' : 'translate-y-0'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-muted-foreground">총 결제금액</span>
          <span className="text-xl font-bold text-primary">{formatPrice(totalPrice)}</span>
        </div>
        <Button 
          className="w-full" 
          size="lg" 
          onClick={() => navigate("/checkout", {
            state: {
              fromCart: true,
              cartItems: items,
              totalPrice,
            }
          })}
        >
          주문하기
        </Button>
      </div>
      
      {/* Spacer for bottom bar + nav */}
      <div className={`flex-shrink-0 transition-all duration-300 ${isNavVisible ? 'h-[180px]' : 'h-[120px]'}`} />
    </div>
  );
};

export default Cart;
