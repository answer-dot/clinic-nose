import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Upload, X, ImagePlus, Trash2, AlertTriangle, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  uploadProductImage,
  type Product,
  type ProductInsert,
} from "@/hooks/useProducts";
import { useHierarchicalCategories } from "@/hooks/useCategories";
import { ImageUploadGuide } from "@/components/admin/ImageUploadGuide";

interface AdminProductFormProps {
  product?: Product | null;
  onClose: () => void;
}

// Category Selection with Dependent Select (대분류 → 중분류)
const CategorySection = ({ 
  formData, 
  setFormData,
}: { 
  formData: ProductInsert; 
  setFormData: React.Dispatch<React.SetStateAction<ProductInsert>>;
}) => {
  const { data: categories } = useHierarchicalCategories();
  const [selectedParent, setSelectedParent] = useState<string>("");
  
  // 현재 선택된 카테고리에서 대분류 추출
  const currentCategory = formData.category || "";
  
  // 대분류 목록 (parent_id가 없는 것들)
  const parentCategories = categories || [];
  
  // 선택된 대분류의 중분류 목록
  const childCategories = parentCategories.find(p => p.slug === selectedParent)?.children || [];
  
  // 초기 대분류 설정 (기존 카테고리가 있을 경우)
  useState(() => {
    if (currentCategory && categories) {
      // 중분류에서 찾기
      for (const parent of categories) {
        const child = parent.children.find(c => c.slug === currentCategory);
        if (child) {
          setSelectedParent(parent.slug);
          break;
        }
        // 대분류 자체인 경우
        if (parent.slug === currentCategory) {
          setSelectedParent(parent.slug);
          break;
        }
      }
    }
  });
  
  const handleParentChange = (value: string) => {
    setSelectedParent(value);
    // 대분류 변경 시 카테고리 초기화
    setFormData(prev => ({ ...prev, category: "" }));
  };
  
  const handleChildChange = (value: string) => {
    setFormData(prev => ({ ...prev, category: value }));
  };
  
  return (
    <div className="space-y-4">
      {/* 대분류 선택 */}
      <div>
        <Label>대분류 *</Label>
        <Select
          value={selectedParent}
          onValueChange={handleParentChange}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="대분류 선택" />
          </SelectTrigger>
          <SelectContent>
            {parentCategories.map((category) => (
              <SelectItem key={category.id} value={category.slug}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 중분류 선택 (대분류 선택 후 표시) */}
      {selectedParent && childCategories.length > 0 && (
        <div>
          <Label>중분류</Label>
          <Select
            value={formData.category || ""}
            onValueChange={handleChildChange}
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="중분류 선택 (선택사항)" />
            </SelectTrigger>
            <SelectContent>
              {childCategories.map((child) => (
                <SelectItem key={child.id} value={child.slug}>
                  {child.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            중분류를 선택하지 않으면 대분류에 등록됩니다.
          </p>
        </div>
      )}
      
      {/* 선택된 카테고리 표시 */}
      {selectedParent && (
        <div className="p-2 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            등록 위치: <span className="font-medium text-foreground">
              {parentCategories.find(p => p.slug === selectedParent)?.name}
              {formData.category && childCategories.find(c => c.slug === formData.category) && (
                <> → {childCategories.find(c => c.slug === formData.category)?.name}</>
              )}
            </span>
          </p>
        </div>
      )}
    </div>
  );
};

// Format number with comma separators
const formatPrice = (value: string | number): string => {
  const num = typeof value === "string" ? value.replace(/[^\d]/g, "") : String(value);
  if (!num) return "";
  return Number(num).toLocaleString("ko-KR");
};

// Parse formatted price back to number
const parsePrice = (value: string): number => {
  return parseInt(value.replace(/[^\d]/g, "") || "0", 10);
};

const AdminProductForm = ({ product, onClose }: AdminProductFormProps) => {
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const descImageInputRef = useRef<HTMLInputElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: product?.name || "",
    slug: product?.slug || "",
    brand: product?.brand || "",
    description: product?.description || "",
    original_price: product?.original_price || undefined as number | undefined,
    sale_price: product?.sale_price || 0,
    discount: product?.discount || undefined as number | undefined,
    cost_price: (product as any)?.cost_price || undefined as number | undefined,
    category: product?.category || "",
    image_url: product?.image_url || "",
    description_images: (Array.isArray(product?.description_images) ? product.description_images : []) as string[],
    description_text: product?.description_text || "",
    is_adult: product?.is_adult || false,
    is_new: product?.is_new || false,
    // 태그/키워드 필드
    tags: (product?.tags || []) as string[],
    // 공동구매 필드
    is_group_buy: (product as any)?.is_group_buy || false,
    group_buy_target: (product as any)?.group_buy_target || undefined as number | undefined,
    group_buy_start_date: (product as any)?.group_buy_start_date || "",
    group_buy_end_date: (product as any)?.group_buy_end_date || "",
    group_buy_price: (product as any)?.group_buy_price || undefined as number | undefined,
  });
  
  const [tagInput, setTagInput] = useState("");

  const [originalPriceDisplay, setOriginalPriceDisplay] = useState(
    product?.original_price ? formatPrice(product.original_price) : ""
  );
  const [salePriceDisplay, setSalePriceDisplay] = useState(
    product?.sale_price ? formatPrice(product.sale_price) : ""
  );
  const [costPriceDisplay, setCostPriceDisplay] = useState(
    (product as any)?.cost_price ? formatPrice((product as any).cost_price) : ""
  );
  const [groupBuyPriceDisplay, setGroupBuyPriceDisplay] = useState(
    (product as any)?.group_buy_price ? formatPrice((product as any).group_buy_price) : ""
  );
  const [groupBuyTargetDisplay, setGroupBuyTargetDisplay] = useState(
    (product as any)?.group_buy_target ? String((product as any).group_buy_target) : ""
  );

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(
    product?.image_url || ""
  );
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Description images state
  const [descImageFiles, setDescImageFiles] = useState<File[]>([]);
  const existingDescImages = Array.isArray(product?.description_images) ? product.description_images as string[] : [];
  const [descImagePreviews, setDescImagePreviews] = useState<string[]>(existingDescImages);
  const [isDescDragging, setIsDescDragging] = useState(false);


  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("이미지 파일만 업로드 가능합니다.");
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageFile(file);
  }, []);

  const removeImage = () => {
    setImageFile(null);
    setImagePreview("");
    setFormData((prev) => ({ ...prev, image_url: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleOriginalPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPrice(e.target.value);
    setOriginalPriceDisplay(formatted);
    const originalPrice = parsePrice(formatted) || undefined;
    setFormData((prev) => {
      const newData = { ...prev, original_price: originalPrice };
      // 할인율 자동 계산
      if (originalPrice && prev.sale_price && prev.sale_price > 0) {
        const discount = Math.round(((originalPrice - prev.sale_price) / originalPrice) * 100);
        newData.discount = discount > 0 ? discount : undefined;
      }
      return newData;
    });
  };

  const handleSalePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPrice(e.target.value);
    setSalePriceDisplay(formatted);
    const salePrice = parsePrice(formatted);
    setFormData((prev) => {
      const newData = { ...prev, sale_price: salePrice };
      // 할인율 자동 계산
      if (prev.original_price && salePrice > 0) {
        const discount = Math.round(((prev.original_price - salePrice) / prev.original_price) * 100);
        newData.discount = discount > 0 ? discount : undefined;
      }
      return newData;
    });
  };

  const handleCostPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPrice(e.target.value);
    setCostPriceDisplay(formatted);
    setFormData((prev) => ({
      ...prev,
      cost_price: parsePrice(formatted) || undefined,
    }));
  };

  // 예상 수익 계산 (판매가 - 사입가)
  const expectedProfit = formData.sale_price && formData.cost_price 
    ? formData.sale_price - formData.cost_price 
    : null;
  
  const profitMargin = formData.sale_price && formData.cost_price && formData.sale_price > 0
    ? Math.round(((formData.sale_price - formData.cost_price) / formData.sale_price) * 100)
    : null;

  // Description image handlers
  const handleDescImageFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(file => {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name}은(는) 이미지 파일이 아닙니다.`);
        return false;
      }
      return true;
    });

    setDescImageFiles(prev => [...prev, ...validFiles]);

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDescImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDescImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) handleDescImageFiles(files);
  };

  const handleDescDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDescDragging(true);
  }, []);

  const handleDescDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDescDragging(false);
  }, []);

  const handleDescDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDescDragging(false);
    const files = e.dataTransfer.files;
    if (files) handleDescImageFiles(files);
  }, []);

  const removeDescImage = (index: number) => {
    const existingUrlsCount = existingDescImages.length;
    
    if (index < existingUrlsCount) {
      // Remove from existing URLs
      setDescImagePreviews(prev => prev.filter((_, i) => i !== index));
      setFormData(prev => ({
        ...prev,
        description_images: prev.description_images.filter((_, i) => i !== index),
      }));
    } else {
      // Remove from new files
      const fileIndex = index - existingUrlsCount;
      setDescImageFiles(prev => prev.filter((_, i) => i !== fileIndex));
      setDescImagePreviews(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 기본 유효성 검사는 productData 생성 전에 진행

    try {
      setUploading(true);
      let imageUrl = formData.image_url;

      // Upload main image if new file selected
      if (imageFile) {
        imageUrl = await uploadProductImage(imageFile);
      }

      // Upload description images
      const existingDescUrls = formData.description_images.filter(url => typeof url === 'string' && url.startsWith('http'));
      const newDescUrls: string[] = [];
      
      for (const file of descImageFiles) {
        const url = await uploadProductImage(file);
        newDescUrls.push(url);
      }

      const allDescImages = [...existingDescUrls, ...newDescUrls];

      // Generate slug if not exists
      const slug = formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9가-힣-]/g, '');

      // 필수 필드 유효성 검사
      if (!formData.name.trim()) {
        toast.error("상품명을 입력해주세요.");
        return;
      }
      
      if (!formData.sale_price || formData.sale_price <= 0) {
        toast.error("판매가격은 0보다 커야 합니다.");
        return;
      }

      const productData = {
        name: formData.name.trim(),
        slug,
        brand: formData.brand?.trim() || null,
        description: formData.description?.trim() || null,
        original_price: formData.original_price || null,
        sale_price: formData.sale_price,
        price: formData.sale_price, // price 필드도 동기화
        discount: formData.discount || null,
        cost_price: formData.cost_price || null,
        category: formData.category || null,
        image_url: imageUrl || null,
        description_images: allDescImages.length > 0 ? allDescImages : null,
        description_text: formData.description_text?.trim() || null,
        is_adult: formData.is_adult || false,
        is_new: formData.is_new || false,
        is_active: true,
        // 태그/키워드 필드
        tags: formData.tags.length > 0 ? formData.tags : null,
        // 공동구매 필드 - 기본값 처리
        is_group_buy: formData.is_group_buy || false,
        group_buy_target: formData.is_group_buy && formData.group_buy_target ? formData.group_buy_target : null,
        group_buy_start_date: formData.is_group_buy && formData.group_buy_start_date ? formData.group_buy_start_date : null,
        group_buy_end_date: formData.is_group_buy && formData.group_buy_end_date ? formData.group_buy_end_date : null,
        group_buy_price: formData.is_group_buy && formData.group_buy_price ? formData.group_buy_price : null,
        group_buy_current_participants: 0,
      };

      if (product) {
        await updateProduct.mutateAsync({ id: product.id, ...productData });
        toast.success("상품이 수정되었습니다.");
        onClose();
      } else {
        await createProduct.mutateAsync(productData);
        toast.success("상품이 등록되었습니다.");
        onClose();
      }
    } catch (error: any) {
      console.error("상품 저장 에러:", error);
      
      // 구체적인 에러 메시지 제공
      let errorMessage = "저장에 실패했습니다.";
      
      if (error.message) {
        if (error.message.includes("duplicate key")) {
          errorMessage = "이미 동일한 상품명(slug)이 존재합니다.";
        } else if (error.message.includes("null value")) {
          errorMessage = "필수 필드가 비어있습니다. 상품명과 가격을 확인해주세요.";
        } else if (error.message.includes("violates")) {
          errorMessage = "입력값이 올바르지 않습니다.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const calculateDiscount = () => {
    if (formData.original_price && formData.sale_price) {
      const discount = Math.round(
        ((formData.original_price - formData.sale_price) /
          formData.original_price) *
          100
      );
      setFormData((prev) => ({ ...prev, discount: discount > 0 ? discount : undefined }));
    }
  };

  return (
    <div className="p-4 pb-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold">
            {product ? "상품 수정" : "상품 등록"}
          </h1>
        </div>
        
        {/* Delete Button in Header - Only shown when editing */}
        {product && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5 h-8 px-2.5"
                disabled={isDeleting}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="text-xs">삭제</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="max-w-[90vw] sm:max-w-md">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  상품 삭제 확인
                </AlertDialogTitle>
                <AlertDialogDescription className="text-left">
                  정말 삭제할까요?
                  <br />
                  <span className="text-destructive font-medium">
                    "{product.name}"
                  </span>
                  <br />
                  <span className="text-xs text-muted-foreground mt-2 block">
                    이 작업은 되돌릴 수 없습니다.
                  </span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive hover:bg-destructive/90"
                  onClick={async () => {
                    try {
                      setIsDeleting(true);
                      await deleteProduct.mutateAsync(product.id);
                      toast.success("상품이 삭제되었습니다.");
                      onClose();
                    } catch (error: any) {
                      toast.error("삭제 실패: " + error.message);
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  disabled={isDeleting}
                >
                  {isDeleting ? "삭제 중..." : "삭제"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Image Upload with Drag & Drop */}
        <div>
          <Label className="text-sm font-medium">대표 이미지 (Thumbnail)</Label>
          <ImageUploadGuide variant="thumbnail" className="mt-1.5 mb-2" />
          <div className="mt-2">
            {imagePreview ? (
              <div className="relative w-full max-w-[280px] aspect-square rounded-xl overflow-hidden border border-border mx-auto">
                <img
                  src={imagePreview}
                  alt="미리보기"
                  className="w-full h-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 w-8 h-8"
                  onClick={removeImage}
                >
                  <X className="w-4 h-4" />
                </Button>
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs py-1.5 text-center">
                  1:1 비율 미리보기
                </div>
              </div>
            ) : (
              <label
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center w-full max-w-[280px] aspect-square mx-auto border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
                  isDragging
                    ? "border-primary bg-primary/10"
                    : "border-muted-foreground/25 hover:bg-muted/50"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <ImagePlus className={`w-6 h-6 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <span className="text-sm font-medium text-muted-foreground mb-1 text-center px-4">
                  {isDragging ? "여기에 놓으세요!" : "이미지를 드래그하거나 클릭"}
                </span>
                <span className="text-xs text-muted-foreground">
                  1080×1080px 권장 (JPG, PNG, WEBP)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Basic Info */}
        <div>
          <Label htmlFor="name">상품명 *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="상품명을 입력하세요"
            className="mt-1"
            required
          />
        </div>

        <div>
          <Label htmlFor="brand">브랜드</Label>
          <Input
            id="brand"
            value={formData.brand}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, brand: e.target.value }))
            }
            placeholder="브랜드명 (예: SHISEIDO)"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="description">상품 설명</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, description: e.target.value }))
            }
            placeholder="상품에 대한 상세 설명을 입력하세요"
            rows={3}
            className="mt-1"
          />
        </div>

        {/* Pricing with Korean Won formatting */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="original_price">정가</Label>
            <div className="relative mt-1">
              <Input
                id="original_price"
                type="text"
                inputMode="numeric"
                value={originalPriceDisplay}
                onChange={handleOriginalPriceChange}
                onBlur={calculateDiscount}
                placeholder="0"
                className="pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                원
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="sale_price">판매가 *</Label>
            <div className="relative mt-1">
              <Input
                id="sale_price"
                type="text"
                inputMode="numeric"
                value={salePriceDisplay}
                onChange={handleSalePriceChange}
                onBlur={calculateDiscount}
                placeholder="0"
                className="pr-8"
                required
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                원
              </span>
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="discount">할인율</Label>
          <div className="relative mt-1">
            <Input
              id="discount"
              type="number"
              value={formData.discount || ""}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  discount: e.target.value ? parseInt(e.target.value) : undefined,
                }))
              }
              placeholder="정가와 판매가 입력 시 자동 계산"
              className="pr-8"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              %
            </span>
          </div>
        </div>

        {/* 사입가 및 마진 관리 섹션 (어드민 전용) */}
        <div className="border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 bg-emerald-50/50 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              ₩
            </div>
            <div>
              <Label className="text-sm font-medium">사입가 관리</Label>
              <p className="text-xs text-muted-foreground">어드민 전용 - 고객에게 노출되지 않음</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <Label htmlFor="cost_price">사입가</Label>
              <div className="relative mt-1">
                <Input
                  id="cost_price"
                  type="text"
                  inputMode="numeric"
                  value={costPriceDisplay}
                  onChange={handleCostPriceChange}
                  placeholder="0"
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  원
                </span>
              </div>
            </div>

            {/* 예상 수익 표시 */}
            {expectedProfit !== null && (
              <div className={`p-3 rounded-lg ${expectedProfit >= 0 ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">예상 수익</span>
                  <span className={`font-bold ${expectedProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                    {expectedProfit >= 0 ? '+' : ''}{expectedProfit.toLocaleString()}원
                  </span>
                </div>
                {profitMargin !== null && (
                  <div className="flex items-center justify-between text-xs mt-1">
                    <span className="text-muted-foreground">마진율</span>
                    <span className={`font-medium ${profitMargin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {profitMargin}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Category */}
        <CategorySection 
          formData={formData} 
          setFormData={setFormData} 
        />

        {/* Tags/Keywords Section */}
        <div className="border border-blue-200 dark:border-blue-800 rounded-lg p-4 bg-blue-50/50 dark:bg-blue-950/20">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              #
            </div>
            <div>
              <Label className="text-sm font-medium">검색 태그</Label>
              <p className="text-xs text-muted-foreground">인기 키워드와 매칭될 태그를 입력하세요</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    const tag = tagInput.trim().toLowerCase();
                    if (tag && !formData.tags.includes(tag)) {
                      setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
                    }
                    setTagInput("");
                  }
                }}
                placeholder="태그 입력 후 Enter (예: 맨투맨, 후드티)"
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const tag = tagInput.trim().toLowerCase();
                  if (tag && !formData.tags.includes(tag)) {
                    setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
                  }
                  setTagInput("");
                }}
                disabled={!tagInput.trim()}
              >
                추가
              </Button>
            </div>
            
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-xs"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((_, i) => i !== index),
                        }));
                      }}
                      className="ml-0.5 hover:text-blue-900 dark:hover:text-blue-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            
            <p className="text-xs text-muted-foreground">
              💡 팁: 인기 키워드로 등록된 단어와 동일하게 입력하면 해당 키워드 검색 시 이 상품이 우선 노출됩니다.
            </p>
          </div>
        </div>

        {/* NEW 노출 Toggle (수동 관리) */}
        <div className="border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 bg-emerald-50/50 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                NEW
              </div>
              <div>
                <Label htmlFor="is_new" className="text-sm font-medium cursor-pointer">
                  NEW 섹션 노출
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  메인 페이지 '일본직구' 및 NEW 페이지에 노출
                </p>
              </div>
            </div>
            <Switch
              id="is_new"
              checked={formData.is_new || false}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, is_new: checked }))
              }
            />
          </div>
          {formData.is_new && (
            <div className="mt-3 p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded text-xs text-emerald-700 dark:text-emerald-400">
              ✅ 이 상품이 메인 페이지 '일본직구' 섹션과 NEW 페이지에 노출됩니다.
            </div>
          )}
        </div>

        {/* Adult Product Toggle */}
        <div className="border border-red-200 dark:border-red-800 rounded-lg p-4 bg-red-50/50 dark:bg-red-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                19
              </div>
              <div>
                <Label htmlFor="is_adult" className="text-sm font-medium cursor-pointer">
                  성인 전용 상품
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  주류, 담배 등 만 19세 이상 구매 가능 상품
                </p>
              </div>
            </div>
            <Switch
              id="is_adult"
              checked={formData.is_adult || false}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, is_adult: checked }))
              }
            />
          </div>
          {formData.is_adult && (
            <div className="mt-3 p-2 bg-red-100 dark:bg-red-900/30 rounded text-xs text-red-700 dark:text-red-400 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                성인 상품으로 설정 시 상품 목록과 상세 페이지에 '19세 미만 판매금지' 배지가 표시되며, 
                구매 전 성인인증이 필요합니다.
              </span>
            </div>
          )}
        </div>

        {/* 공동구매 설정 */}
        <div className="border border-blue-200 dark:border-blue-800 rounded-lg p-4 bg-blue-50/50 dark:bg-blue-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                공구
              </div>
              <div>
                <Label htmlFor="is_group_buy" className="text-sm font-medium cursor-pointer">
                  공동구매 상품
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  공동구매로 진행할 상품 (목표 인원, 기간 설정)
                </p>
              </div>
            </div>
            <Switch
              id="is_group_buy"
              checked={formData.is_group_buy || false}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, is_group_buy: checked }))
              }
            />
          </div>
          
          {/* 공동구매 상세 설정 - 체크 시 표시 */}
          {formData.is_group_buy && (
            <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-700 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* 공구가격 */}
                <div>
                  <Label className="text-sm">공구가격 *</Label>
                  <div className="relative mt-1">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={groupBuyPriceDisplay}
                      onChange={(e) => {
                        const formatted = formatPrice(e.target.value);
                        setGroupBuyPriceDisplay(formatted);
                        setFormData((prev) => ({ ...prev, group_buy_price: parsePrice(formatted) || undefined }));
                      }}
                      placeholder="0"
                      className="pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      원
                    </span>
                  </div>
                </div>
                
                {/* 목표 수량 */}
                <div>
                  <Label className="text-sm">목표 수량 *</Label>
                  <div className="relative mt-1">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={groupBuyTargetDisplay}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^\d]/g, "");
                        setGroupBuyTargetDisplay(value);
                        setFormData((prev) => ({ ...prev, group_buy_target: parseInt(value) || undefined }));
                      }}
                      placeholder="50"
                      className="pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      명
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 w-full">
                {/* 시작일 */}
                <div className="flex-1 min-w-0">
                  <Label className="text-sm">시작일</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal mt-1",
                          !formData.group_buy_start_date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
                        {formData.group_buy_start_date ? (
                          format(new Date(formData.group_buy_start_date), "PPP", { locale: ko })
                        ) : (
                          <span>날짜 선택</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[9999]" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.group_buy_start_date ? new Date(formData.group_buy_start_date) : undefined}
                        onSelect={(date) =>
                          setFormData((prev) => ({ ...prev, group_buy_start_date: date ? date.toISOString() : "" }))
                        }
                        initialFocus
                        className="pointer-events-auto"
                        locale={ko}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                {/* 종료일 */}
                <div className="flex-1 min-w-0">
                  <Label className="text-sm">종료일</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal mt-1",
                          !formData.group_buy_end_date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
                        {formData.group_buy_end_date ? (
                          format(new Date(formData.group_buy_end_date), "PPP", { locale: ko })
                        ) : (
                          <span>날짜 선택</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[9999]" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.group_buy_end_date ? new Date(formData.group_buy_end_date) : undefined}
                        onSelect={(date) =>
                          setFormData((prev) => ({ ...prev, group_buy_end_date: date ? date.toISOString() : "" }))
                        }
                        initialFocus
                        className="pointer-events-auto"
                        locale={ko}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded text-xs text-blue-700 dark:text-blue-400">
                ✅ 공동구매 설정 완료 시 공동구매 페이지와 메인 공동구매 섹션에 노출됩니다.
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-border my-6" />

        {/* Description Text */}
        <div>
          <Label htmlFor="description_text" className="text-base font-semibold">상세 설명 텍스트</Label>
          <p className="text-xs text-muted-foreground mt-1 mb-2">
            상품 상세 페이지에 표시될 추가 공지사항이나 안내 문구를 입력하세요.
          </p>
          <Textarea
            id="description_text"
            value={formData.description_text || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, description_text: e.target.value }))
            }
            placeholder="예: 본 상품은 일본 현지에서 직배송됩니다. 배송기간은 약 7-14일 소요됩니다."
            rows={4}
            className="mt-1"
          />
        </div>

        {/* Description Images Upload */}
        <div>
          <Label className="text-base font-semibold">상세 설명 이미지 (Description Images)</Label>
          <ImageUploadGuide variant="detail" className="mt-1.5 mb-2" />

        {/* 이미지 미리보기 (단순 목록 형태) */}
          {descImagePreviews.length > 0 && (
            <div className="space-y-3 mb-4">
              {descImagePreviews.map((preview, index) => (
                <div
                  key={index}
                  className="relative rounded-lg overflow-hidden border border-border bg-muted"
                >
                  <div className="flex items-center gap-3 p-3">
                    <span className="text-sm font-medium text-muted-foreground min-w-[24px]">
                      {index + 1}
                    </span>
                    <img
                      src={preview}
                      alt={`상세 이미지 ${index + 1}`}
                      className="w-full max-w-[200px] h-auto rounded"
                      style={{ objectFit: 'contain' }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="ml-auto w-8 h-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removeDescImage(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upload area */}
          <label
            onDragOver={handleDescDragOver}
            onDragLeave={handleDescDragLeave}
            onDrop={handleDescDrop}
            className={`flex flex-col items-center justify-center w-full py-8 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
              isDescDragging
                ? "border-primary bg-primary/10"
                : "border-muted-foreground/25 hover:bg-muted/50"
            }`}
          >
            <Upload className={`w-8 h-8 mb-2 ${isDescDragging ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm font-medium text-muted-foreground mb-1 text-center px-4">
              {isDescDragging ? "여기에 놓으세요!" : "상세 이미지를 드래그하거나 클릭하여 추가"}
            </span>
            <span className="text-xs text-muted-foreground">
              여러 장 선택 가능 (JPG, PNG, WEBP)
            </span>
            <input
              ref={descImageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleDescImageChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full h-12 text-base font-medium"
          disabled={uploading || createProduct.isPending || updateProduct.isPending}
        >
          {uploading
            ? "업로드 중..."
            : product
              ? "수정 완료"
              : "상품 등록"}
        </Button>
      </form>

    </div>
  );
};

export default AdminProductForm;
