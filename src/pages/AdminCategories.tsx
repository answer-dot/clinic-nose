import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, FolderTree, Image, X } from "lucide-react";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useAllCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  useDeleteCategoryWithProducts,
  useProductCountByCategory,
  type Category,
} from "@/hooks/useCategories";
import { generateCategoryPath } from "@/utils/koreanToSlug";
import { SortableCategoryItem } from "@/components/SortableCategoryItem";
import { uploadCategoryBannerImage } from "@/hooks/useCategoryBanners";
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
import { ImageUploadGuide } from "@/components/admin/ImageUploadGuide";

const AdminCategories = () => {
  const { data: categories, isLoading } = useAllCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const deleteCategoryWithProducts = useDeleteCategoryWithProducts();

  // 삭제 확인 팝업 상태
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const { data: productCount = 0 } = useProductCountByCategory(categoryToDelete?.id);

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPath, setNewPath] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPathManuallyEdited, setNewPathManuallyEdited] = useState(false);

  // Edit modal state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editPath, setEditPath] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPathManuallyEdited, setEditPathManuallyEdited] = useState(false);
  const [editBannerImage, setEditBannerImage] = useState<string | null>(null);
  const [editBannerFile, setEditBannerFile] = useState<File | null>(null);
  const [editBannerPreview, setEditBannerPreview] = useState<string | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Get parent categories only (대분류만)
  const parentCategories = categories?.filter(c => !c.parent_id) || [];
  
  // Get child categories by parent ID (중분류)
  const getChildCategories = (parentId: string) => {
    return categories?.filter(c => c.parent_id === parentId) || [];
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = parentCategories.findIndex(c => c.id === active.id);
    const newIndex = parentCategories.findIndex(c => c.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Update display_order for affected categories
    try {
      const reorderedCategories = [...parentCategories];
      const [movedItem] = reorderedCategories.splice(oldIndex, 1);
      reorderedCategories.splice(newIndex, 0, movedItem);

      // Update each category's display_order
      const updatePromises = reorderedCategories.map((cat, index) => 
        updateCategory.mutateAsync({
          id: cat.id,
          display_order: index + 1,
        })
      );

      await Promise.all(updatePromises);
      toast.success("카테고리 순서가 변경되었습니다.");
    } catch (error: any) {
      toast.error("순서 변경 실패: " + error.message);
    }
  };

  const handleAddCategory = async () => {
    if (!newName.trim()) {
      toast.error("카테고리 이름을 입력해주세요.");
      return;
    }

    const path = newPath.trim() || generateCategoryPath(newName);

    try {
      await createCategory.mutateAsync({
        name: newName.trim(),
        slug: generateCategoryPath(newName).replace('/category/', ''),
        path: path,
        description: newDescription.trim() || null,
        icon_url: null,
        image_url: null,
        display_order: (parentCategories?.length || 0) + 1,
        sort_order: (parentCategories?.length || 0) + 1,
        is_active: true,
        is_adult: false,
        parent_id: null,
      });
      toast.success("카테고리가 추가되었습니다.");
      resetAddForm();
    } catch (error: any) {
      toast.error("추가 실패: " + error.message);
    }
  };

  const resetAddForm = () => {
    setNewName("");
    setNewPath("");
    setNewDescription("");
    setIsAdding(false);
    setNewPathManuallyEdited(false);
  };

  const handleOpenEditModal = (category: Category) => {
    setEditingCategory(category);
    setEditName(category.name);
    setEditPath(category.path || "");
    setEditDescription(category.description || "");
    setEditBannerImage(category.image_url || null);
    setEditBannerFile(null);
    setEditBannerPreview(null);
    setEditPathManuallyEdited(false);
  };

  const handleCloseEditModal = () => {
    setEditingCategory(null);
    setEditName("");
    setEditPath("");
    setEditDescription("");
    setEditBannerImage(null);
    setEditBannerFile(null);
    setEditBannerPreview(null);
    setEditPathManuallyEdited(false);
  };

  const handleBannerFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("파일 크기는 5MB 이하여야 합니다.");
      return;
    }

    setEditBannerFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setEditBannerPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBanner = () => {
    setEditBannerImage(null);
    setEditBannerFile(null);
    setEditBannerPreview(null);
  };

  const handleNewNameChange = (value: string) => {
    setNewName(value);
    if (!newPathManuallyEdited && value.trim()) {
      setNewPath(generateCategoryPath(value));
    }
  };

  const handleEditNameChange = (value: string) => {
    setEditName(value);
    if (!editPathManuallyEdited && value.trim()) {
      setEditPath(generateCategoryPath(value));
    }
  };

  const handleEditPathChange = (value: string) => {
    setEditPath(value);
    setEditPathManuallyEdited(true);
  };

  const handleSaveEdit = async () => {
    if (!editingCategory || !editName.trim()) return;

    setIsUploadingBanner(true);
    try {
      let imageUrl = editBannerImage;

      // 새 배너 이미지 업로드
      if (editBannerFile) {
        imageUrl = await uploadCategoryBannerImage(editBannerFile);
      }

      await updateCategory.mutateAsync({
        id: editingCategory.id,
        name: editName.trim(),
        path: editPath.trim(),
        description: editDescription.trim() || null,
        image_url: imageUrl,
        parent_id: null,
      });
      toast.success("카테고리가 수정되었습니다.");
      handleCloseEditModal();
    } catch (error: any) {
      toast.error("수정 실패: " + error.message);
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleToggleActive = async (category: Category) => {
    try {
      // 비활성화 시 속한 상품도 자동으로 숨김 처리
      if (category.is_active) {
        const { data: products } = await supabase
          .from("products")
          .select("id")
          .eq("category_id", category.id);
        
        if (products && products.length > 0) {
          // 상품들을 비활성화
          await supabase
            .from("products")
            .update({ is_active: false })
            .in("id", products.map(p => p.id));
        }
      }
      
      await updateCategory.mutateAsync({
        id: category.id,
        is_active: !category.is_active,
      });
      toast.success(category.is_active ? "카테고리가 비활성화되었습니다." : "카테고리가 활성화되었습니다.");
    } catch (error: any) {
      toast.error("변경 실패: " + error.message);
    }
  };

  // 삭제 버튼 클릭 시 확인 팝업 표시
  const handleDeleteClick = () => {
    if (!editingCategory) return;
    setCategoryToDelete(editingCategory);
    setDeleteConfirmOpen(true);
  };

  // 미분류로 이동 후 삭제
  const handleDeleteWithMoveToUncategorized = async () => {
    if (!categoryToDelete) return;
    
    try {
      await deleteCategoryWithProducts.mutateAsync({
        categoryId: categoryToDelete.id,
        action: 'move_to_uncategorized',
      });
      toast.success("카테고리가 삭제되었습니다. 상품들은 미분류로 이동되었습니다.");
      setDeleteConfirmOpen(false);
      setCategoryToDelete(null);
      handleCloseEditModal();
    } catch (error: any) {
      toast.error("삭제 실패: " + error.message);
    }
  };

  // 판매 중단 후 삭제
  const handleDeleteWithDeactivateProducts = async () => {
    if (!categoryToDelete) return;
    
    try {
      await deleteCategoryWithProducts.mutateAsync({
        categoryId: categoryToDelete.id,
        action: 'deactivate_products',
      });
      toast.success("카테고리가 삭제되었습니다. 상품들은 판매 중단 처리되었습니다.");
      setDeleteConfirmOpen(false);
      setCategoryToDelete(null);
      handleCloseEditModal();
    } catch (error: any) {
      toast.error("삭제 실패: " + error.message);
    }
  };

  // 상품 없이 바로 삭제
  const handleDeleteDirectly = async () => {
    if (!categoryToDelete) return;
    
    try {
      await deleteCategory.mutateAsync(categoryToDelete.id);
      toast.success("카테고리가 삭제되었습니다.");
      setDeleteConfirmOpen(false);
      setCategoryToDelete(null);
      handleCloseEditModal();
    } catch (error: any) {
      toast.error("삭제 실패: " + error.message);
    }
  };

  // 중분류 추가 핸들러 - 슬래시를 하이픈으로 변환
  const handleAddSubcategory = async (parentId: string, name: string) => {
    const parent = parentCategories.find(c => c.id === parentId);
    if (!parent) return;

    // 슬래시를 하이픈으로 변환하여 URL 안전한 slug 생성
    const safeSlug = name.toLowerCase()
      .replace(/\//g, '-')  // 슬래시를 하이픈으로
      .replace(/\s+/g, '-') // 공백을 하이픈으로
      .replace(/-+/g, '-')  // 여러 하이픈을 하나로
      .replace(/^-|-$/g, ''); // 앞뒤 하이픈 제거

    try {
      await createCategory.mutateAsync({
        name: name,
        slug: `${parent.slug}-${safeSlug}`,
        path: `${parent.path}/${safeSlug}`,
        description: null,
        icon_url: null,
        image_url: null,
        display_order: getChildCategories(parentId).length + 1,
        sort_order: getChildCategories(parentId).length + 1,
        is_active: true,
        is_adult: parent.is_adult || false,
        parent_id: parentId,
      });
      toast.success("중분류가 추가되었습니다.");
    } catch (error: any) {
      toast.error("중분류 추가 실패: " + error.message);
      throw error;
    }
  };

  // 중분류 삭제 핸들러
  const handleDeleteSubcategory = async (subcategory: Category) => {
    try {
      await deleteCategory.mutateAsync(subcategory.id);
      toast.success("중분류가 삭제되었습니다.");
    } catch (error: any) {
      toast.error("중분류 삭제 실패: " + error.message);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="h-40 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="space-y-3">
        <h1 className="text-xl md:text-2xl font-bold">카테고리 관리</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          카테고리를 관리합니다. 드래그하여 순서를 변경할 수 있습니다.
        </p>
      </div>

      {/* Add Category Card */}
      <Card>
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-base md:text-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-5 h-5" />
              새 카테고리 추가
            </div>
            {!isAdding && (
              <Button 
                size="sm" 
                onClick={() => setIsAdding(true)}
                className="h-8 md:h-9"
              >
                <Plus className="w-4 h-4 mr-1" />
                카테고리 추가
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        {isAdding && (
          <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="new_name">카테고리 이름 *</Label>
                <Input
                  id="new_name"
                  value={newName}
                  onChange={(e) => handleNewNameChange(e.target.value)}
                  placeholder="예: BEST, NEW, FOOD"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="new_path">경로 (자동 생성)</Label>
                <Input
                  id="new_path"
                  value={newPath}
                  onChange={(e) => {
                    setNewPath(e.target.value);
                    setNewPathManuallyEdited(true);
                  }}
                  placeholder="예: /category/food"
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="new_description">카테고리 설명</Label>
              <Textarea
                id="new_description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="예: 일본 직수입 먹거리"
                className="mt-1 resize-none"
                rows={2}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={handleAddCategory} 
                disabled={createCategory.isPending}
                className="flex-1 sm:flex-none"
              >
                {createCategory.isPending ? "추가 중..." : "저장"}
              </Button>
              <Button 
                variant="outline" 
                onClick={resetAddForm}
                className="flex-1 sm:flex-none"
              >
                취소
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Category List with Drag & Drop */}
      <Card>
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-base md:text-lg">
            카테고리 목록
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {parentCategories.length > 0 ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={parentCategories.map(c => c.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {parentCategories.map((category) => (
                    <SortableCategoryItem
                      key={category.id}
                      category={category}
                      childCategories={getChildCategories(category.id)}
                      onToggleActive={handleToggleActive}
                      onEdit={handleOpenEditModal}
                      onAddSubcategory={handleAddSubcategory}
                      onDeleteSubcategory={handleDeleteSubcategory}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              등록된 카테고리가 없습니다.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <Dialog open={!!editingCategory} onOpenChange={(open) => !open && handleCloseEditModal()}>
        <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-md rounded-xl shadow-xl">
          <DialogHeader>
            <DialogTitle>카테고리 수정</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit_name">카테고리 이름</Label>
              <Input
                id="edit_name"
                value={editName}
                onChange={(e) => handleEditNameChange(e.target.value)}
                placeholder="예: BEST"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit_path">경로</Label>
              <Input
                id="edit_path"
                value={editPath}
                onChange={(e) => handleEditPathChange(e.target.value)}
                placeholder="예: /category/best"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit_description">카테고리 설명</Label>
              <Textarea
                id="edit_description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="예: 가장 인기 있는 베스트셀러 상품들"
                className="resize-none"
                rows={2}
              />
              <p className="text-xs text-muted-foreground">
                이 설명은 카테고리 페이지 상단에 표시됩니다.
              </p>
            </div>

            {/* 배너 이미지 업로드 */}
            <div className="space-y-2">
              <Label>배너 이미지</Label>
              <ImageUploadGuide variant="banner" className="mb-2" />
              <p className="text-xs text-muted-foreground">
                카테고리 페이지 상단에 표시되는 배경 이미지입니다.
              </p>
              
              {(editBannerPreview || editBannerImage) ? (
                <div className="relative rounded-lg overflow-hidden">
                  <img 
                    src={editBannerPreview || editBannerImage || ""} 
                    alt="배너 미리보기"
                    className="w-full h-24 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30" />
                  <button
                    type="button"
                    onClick={handleRemoveBanner}
                    className="absolute top-2 right-2 w-6 h-6 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  className="w-full h-24 border-2 border-dashed border-muted-foreground/30 rounded-lg flex flex-col items-center justify-center gap-1 hover:border-muted-foreground/50 transition-colors"
                >
                  <Image className="w-6 h-6 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">클릭하여 이미지 업로드</span>
                </button>
              )}
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleBannerFileSelect}
                className="hidden"
              />
            </div>
          </div>

          <DialogFooter className="flex-row justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDeleteClick}
              disabled={deleteCategory.isPending || deleteCategoryWithProducts.isPending}
              className="text-muted-foreground hover:text-destructive hover:border-destructive"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              삭제
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleCloseEditModal}
              >
                취소
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={updateCategory.isPending || isUploadingBanner}
              >
                {isUploadingBanner ? "업로드 중..." : updateCategory.isPending ? "저장 중..." : "저장"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 카테고리 삭제 확인 팝업 */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="max-w-[calc(100%-40px)] sm:max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>카테고리 삭제</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  <strong>"{categoryToDelete?.name}"</strong> 카테고리를 삭제하시겠습니까?
                </p>
                {productCount > 0 ? (
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-amber-800 dark:text-amber-200 text-sm font-medium mb-2">
                      ⚠️ 이 카테고리에 {productCount}개의 상품이 있습니다.
                    </p>
                    <p className="text-amber-700 dark:text-amber-300 text-sm">
                      아래에서 상품 처리 방법을 선택해주세요.
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    이 카테고리에 속한 상품이 없습니다.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="w-full sm:w-auto">취소</AlertDialogCancel>
            {productCount > 0 ? (
              <>
                <AlertDialogAction
                  onClick={handleDeleteWithMoveToUncategorized}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
                >
                  미분류로 이동
                </AlertDialogAction>
                <AlertDialogAction
                  onClick={handleDeleteWithDeactivateProducts}
                  className="w-full sm:w-auto bg-destructive hover:bg-destructive/90"
                >
                  모두 판매 중단
                </AlertDialogAction>
              </>
            ) : (
              <AlertDialogAction
                onClick={handleDeleteDirectly}
                className="w-full sm:w-auto bg-destructive hover:bg-destructive/90"
              >
                삭제
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminCategories;
