import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useProducts, type CombinedProduct } from "@/hooks/useProducts";
import { Search, Package, Check, X } from "lucide-react";

interface ProductSelectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedProductIds: string[];
  onConfirm: (productIds: string[]) => void;
}

export function ProductSelectModal({
  open,
  onOpenChange,
  selectedProductIds,
  onConfirm,
}: ProductSelectModalProps) {
  const { data: products, isLoading } = useProducts();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>(selectedProductIds);

  // Sync with external selection when modal opens
  useEffect(() => {
    if (open) {
      setSelected(selectedProductIds);
    }
  }, [open, selectedProductIds]);

  const filteredProducts = products?.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.brand?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleToggle = (productId: string) => {
    setSelected((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleConfirm = () => {
    onConfirm(selected);
    onOpenChange(false);
  };

  const handleSelectAll = () => {
    const allIds = filteredProducts.map((p) => p.id);
    setSelected((prev) => {
      const newSelected = new Set(prev);
      allIds.forEach((id) => newSelected.add(id));
      return Array.from(newSelected);
    });
  };

  const handleDeselectAll = () => {
    setSelected([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            기획전 상품 선택
          </DialogTitle>
          <DialogDescription>
            기획전에 포함할 상품을 선택하세요. ({selected.length}개 선택됨)
          </DialogDescription>
        </DialogHeader>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="상품명 또는 브랜드 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleSelectAll}>
            전체 선택
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleDeselectAll}>
            전체 해제
          </Button>
        </div>

        {/* Product List */}
        <ScrollArea className="flex-1 min-h-0 border rounded-lg">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">
              상품을 불러오는 중...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
              검색 결과가 없습니다
            </div>
          ) : (
            <div className="divide-y">
              {filteredProducts.map((product) => {
                const isSelected = selected.includes(product.id);
                return (
                  <label
                    key={product.id}
                    className={`flex items-center gap-3 p-3 cursor-pointer transition-colors hover:bg-muted/50 ${
                      isSelected ? "bg-primary/5" : ""
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleToggle(product.id)}
                    />
                    <div className="w-12 h-12 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.brand && <span className="mr-2">{product.brand}</span>}
                        <span className="text-primary font-medium">
                          {product.sale_price?.toLocaleString()}원
                        </span>
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="w-5 h-5 text-primary flex-shrink-0" />
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button type="button" onClick={handleConfirm}>
            {selected.length}개 상품 선택 완료
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Selected products display component for form
interface SelectedProductsListProps {
  productIds: string[];
  onRemove: (productId: string) => void;
}

export function SelectedProductsList({ productIds, onRemove }: SelectedProductsListProps) {
  const { data: products } = useProducts();

  if (!productIds.length) {
    return null;
  }

  const selectedProducts = products?.filter((p) => productIds.includes(p.id)) || [];

  return (
    <div className="space-y-2">
      {selectedProducts.map((product) => (
        <div
          key={product.id}
          className="flex items-center gap-3 p-2 bg-muted/50 rounded-lg"
        >
          <div className="w-10 h-10 bg-muted rounded overflow-hidden flex-shrink-0">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Package className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{product.name}</p>
            <p className="text-xs text-primary">{product.sale_price?.toLocaleString()}원</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="w-7 h-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(product.id)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}