import { useState, useMemo, useEffect } from "react";
import { useProducts, useDeleteProduct } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { useParentCategories } from "@/hooks/useCategories";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Package, ImageIcon, Filter, Trash2, Download } from "lucide-react";
import AdminProductForm from "@/components/AdminProductForm";
import type { CombinedProduct } from "@/hooks/useProducts";
import { toast } from "sonner";
import { exportProductsToCSV } from "@/utils/exportToCSV";

const AdminProducts = () => {
  const { data: products, isLoading } = useProducts();
  const { data: categories } = useParentCategories();
  const deleteProduct = useDeleteProduct();
  
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CombinedProduct | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reviewCountToDelete, setReviewCountToDelete] = useState(0);

  // 삭제 다이얼로그 열 때 후기 개수 조회
  useEffect(() => {
    const fetchReviewCount = async () => {
      if (showDeleteDialog && selectedIds.size > 0) {
        const { count } = await supabase
          .from('reviews')
          .select('*', { count: 'exact', head: true })
          .in('product_id', Array.from(selectedIds));
        setReviewCountToDelete(count || 0);
      } else {
        setReviewCountToDelete(0);
      }
    };
    fetchReviewCount();
  }, [showDeleteDialog, selectedIds]);

  const handleEdit = (product: CombinedProduct) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  // 카테고리 필터링된 상품 목록
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    if (categoryFilter === "all") return products;
    return products.filter(p => p.category === categoryFilter);
  }, [products, categoryFilter]);

  // 전체 선택/해제
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredProducts.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  // 개별 선택/해제
  const handleSelectOne = (id: string, checked: boolean) => {
    const newSet = new Set(selectedIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedIds(newSet);
  };

  // 전체 선택 상태 확인
  const isAllSelected = filteredProducts.length > 0 && selectedIds.size === filteredProducts.length;
  const isSomeSelected = selectedIds.size > 0 && selectedIds.size < filteredProducts.length;

  // 일괄 삭제 실행 - 낙관적 업데이트 적용
  const handleBulkDelete = async () => {
    setIsDeleting(true);
    
    // 낙관적으로 UI에서 먼저 제거
    const idsToDelete = Array.from(selectedIds);
    setSelectedIds(new Set());
    
    try {
      const deletePromises = idsToDelete.map(id => 
        deleteProduct.mutateAsync(id)
      );
      await Promise.all(deletePromises);
      toast.success(`${idsToDelete.length}개 상품이 삭제되었습니다.`);
    } catch (error) {
      toast.error("삭제 중 오류가 발생했습니다. 페이지를 새로고침해주세요.");
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (showForm) {
    return (
      <div className="max-w-3xl">
        <AdminProductForm
          product={editingProduct as any}
          onClose={handleCloseForm}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 md:gap-6">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold">상품 관리</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            총 {filteredProducts?.length || 0}개의 상품
            {categoryFilter !== "all" && ` (${categoryFilter})`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap shrink-0">
          <Button 
            variant="outline" 
            onClick={() => {
              if (filteredProducts.length === 0) {
                toast.error("다운로드할 상품이 없습니다.");
                return;
              }
              exportProductsToCSV(filteredProducts);
              toast.success("상품 목록이 다운로드되었습니다.");
            }} 
            className="gap-2 h-9 md:h-10 text-sm"
          >
            <Download className="w-4 h-4" />
            리스트 다운로드
          </Button>
          {selectedIds.size > 0 && (
            <Button 
              variant="destructive" 
              onClick={() => setShowDeleteDialog(true)} 
              className="gap-2 h-9 md:h-10 text-sm"
            >
              <Trash2 className="w-4 h-4" />
              선택 삭제 ({selectedIds.size})
            </Button>
          )}
          <Button onClick={() => setShowForm(true)} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            새 상품 등록
          </Button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border/50">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium">카테고리 필터:</span>
        <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setSelectedIds(new Set()); }}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="전체 상품" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 상품</SelectItem>
            {categories?.map((cat) => (
              <SelectItem key={cat.id} value={cat.name}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {categoryFilter !== "all" && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 text-xs"
            onClick={() => { setCategoryFilter("all"); setSelectedIds(new Set()); }}
          >
            필터 초기화
          </Button>
        )}
      </div>

      {/* Product Table */}
      {isLoading ? (
        <div className="text-center py-12 md:py-20">
          <div className="w-8 h-8 md:w-10 md:h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4" />
          <p className="text-muted-foreground text-sm">상품 불러오는 중...</p>
        </div>
      ) : filteredProducts && filteredProducts.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-[50px] text-center">
                    <Checkbox 
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="전체 선택"
                      className={isSomeSelected ? "data-[state=checked]:bg-primary" : ""}
                    />
                  </TableHead>
                  <TableHead className="w-[70px] text-xs font-medium">이미지</TableHead>
                  <TableHead className="text-xs font-medium">상품명</TableHead>
                  <TableHead className="text-xs font-medium">브랜드</TableHead>
                  <TableHead className="text-xs font-medium">카테고리</TableHead>
                  <TableHead className="text-right text-xs font-medium">정가</TableHead>
                  <TableHead className="text-right text-xs font-medium">할인율</TableHead>
                  <TableHead className="text-right text-xs font-medium">판매가</TableHead>
                  <TableHead className="w-[70px] text-center text-xs font-medium">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id} className={`hover:bg-muted/20 ${selectedIds.has(product.id) ? 'bg-primary/5' : ''}`}>
                    <TableCell className="py-2.5 text-center">
                      <Checkbox 
                        checked={selectedIds.has(product.id)}
                        onCheckedChange={(checked) => handleSelectOne(product.id, !!checked)}
                        aria-label={`${product.name} 선택`}
                      />
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="w-12 h-12 bg-muted rounded-lg overflow-hidden">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium max-w-[180px] py-2.5">
                      <p className="truncate text-sm">{product.name}</p>
                      {product.badge && (
                        <span className="inline-block mt-0.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                          {product.badge}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm py-2.5">
                      {product.brand || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm py-2.5">
                      {product.category || "-"}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm py-2.5">
                      {product.original_price
                        ? `${product.original_price.toLocaleString()}원`
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right py-2.5">
                      {product.discount ? (
                        <span className="text-red-500 font-bold text-sm">{product.discount}%</span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary text-sm py-2.5">
                      {product.sale_price.toLocaleString()}원
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8"
                          onClick={() => handleEdit(product)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-border/50">
            {filteredProducts.map((product) => (
              <div key={product.id} className={`p-3 flex gap-3 ${selectedIds.has(product.id) ? 'bg-primary/5' : ''}`}>
                <div className="flex items-center pr-1">
                  <Checkbox 
                    checked={selectedIds.has(product.id)}
                    onCheckedChange={(checked) => handleSelectOne(product.id, !!checked)}
                    aria-label={`${product.name} 선택`}
                  />
                </div>
                <div className="w-16 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{product.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {product.brand || "브랜드 없음"} · {product.category || "카테고리 없음"}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {product.discount && (
                      <span className="text-xs font-bold text-red-500">{product.discount}%</span>
                    )}
                    <span className="text-sm font-bold text-primary">
                      {product.sale_price.toLocaleString()}원
                    </span>
                  </div>
                </div>
                <div className="flex items-center">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-9 h-9"
                    onClick={() => handleEdit(product)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
          <Package className="w-12 h-12 md:w-16 md:h-16 text-muted-foreground mx-auto mb-3 md:mb-4" />
          <p className="text-base md:text-lg font-medium text-muted-foreground">
            {categoryFilter !== "all" ? `'${categoryFilter}' 카테고리에 등록된 상품이 없습니다` : "등록된 상품이 없습니다"}
          </p>
          <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
            {categoryFilter !== "all" ? "다른 카테고리를 선택하거나 새 상품을 등록하세요" : "첫 번째 상품을 등록해보세요"}
          </p>
          <Button onClick={() => setShowForm(true)} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            상품 등록하기
          </Button>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              선택한 상품을 삭제하시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>{selectedIds.size}개의 상품이 영구적으로 삭제됩니다.</p>
              {reviewCountToDelete > 0 && (
                <p className="text-destructive font-medium">
                  ⚠️ 이 상품에 달린 후기 {reviewCountToDelete}개도 함께 삭제됩니다!
                </p>
              )}
              <p className="text-muted-foreground text-xs">이 작업은 되돌릴 수 없습니다.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete} 
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "삭제 중..." : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminProducts;