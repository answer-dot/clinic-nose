import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useCart } from "@/contexts/CartContext";

interface Product {
  id: string;
  name: string;
  brand?: string | null;
  image_url?: string | null;
  sale_price: number;
  original_price?: number | null;
  discount?: number | null;
}

interface PurchaseDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  onPurchase: (quantity: number, options: { size?: string; color?: string }) => void;
}

const PurchaseDrawer = ({ isOpen, onClose, product, onPurchase }: PurchaseDrawerProps) => {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const handleAddToCart = () => {
    // UUID를 그대로 사용 - 해시 충돌 방지
    addToCart({
      id: product.id,
      name: product.name,
      price: product.sale_price,
      image: product.image_url || "/placeholder.svg",
    });
    onClose();
  };

  const handlePurchase = () => {
    onPurchase(quantity, {});
  };

  const totalPrice = (product.sale_price ?? 0) * quantity;

  return (
    <Drawer open={isOpen} onOpenChange={onClose}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="flex items-center justify-between border-b border-border pb-4">
          <DrawerTitle>구매하기</DrawerTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </DrawerHeader>

        <div className="p-4 space-y-4">
          {/* Product Info */}
          <div className="flex gap-4">
            <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
              {product.image_url && (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1">
              {product.brand && (
                <p className="text-xs text-muted-foreground">{product.brand}</p>
              )}
              <p className="font-medium text-sm line-clamp-2">{product.name}</p>
              <p className="font-bold text-primary mt-1">
                {(product.sale_price ?? 0).toLocaleString()}원
              </p>
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between py-3 border-t border-b border-border">
            <span className="text-sm font-medium">수량</span>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-8 text-center font-medium">{quantity}</span>
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Total */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">총 상품 금액</span>
            <span className="text-xl font-bold text-primary">
              {totalPrice.toLocaleString()}원
            </span>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1 h-12 gap-2"
              onClick={handleAddToCart}
            >
              <ShoppingCart className="w-5 h-5" />
              장바구니
            </Button>
            <Button
              className="flex-1 h-12 bg-red-500 hover:bg-red-600 font-bold"
              onClick={handlePurchase}
            >
              바로 구매
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default PurchaseDrawer;
