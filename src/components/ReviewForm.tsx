import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, Camera, X, Loader2, ShieldCheck, ShoppingBag, AlertCircle, Truck } from "lucide-react";
import { useCreateReview, useCanWriteReview, usePointSettings, REVIEW_QUICK_TAGS } from "@/hooks/useReviews";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ReviewFormProps {
  productId: string;
  onSuccess?: () => void;
}

const ReviewForm = ({ productId, onSuccess }: ReviewFormProps) => {
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const createReview = useCreateReview();
  const { data: pointSettings } = usePointSettings();
  const { data: eligibilityData, isLoading: isCheckingEligibility } = useCanWriteReview(productId);

  // Auto-select first eligible order
  useEffect(() => {
    if (eligibilityData?.eligibleOrders?.length > 0 && !selectedOrderId) {
      setSelectedOrderId(eligibilityData.eligibleOrders[0].id);
    }
  }, [eligibilityData, selectedOrderId]);

  const handleTagToggle = (tagId: string) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(t => t !== tagId)
        : [...prev, tagId]
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("이미지 크기는 5MB 이하로 업로드해주세요.");
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedOrderId) {
      toast.error("리뷰를 작성할 주문을 선택해주세요.");
      return;
    }
    if (!content.trim()) {
      toast.error("후기 내용을 입력해주세요.");
      return;
    }

    let imageUrl: string | undefined;

    // Upload image if exists
    if (imageFile) {
      setIsUploading(true);
      try {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `reviews/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from("products")
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      } catch (error: any) {
        toast.error("이미지 업로드 실패: " + error.message);
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    // Convert tag IDs to labels
    const tagLabels = selectedTags.map(tagId => {
      const tag = REVIEW_QUICK_TAGS.find(t => t.id === tagId);
      return tag?.label || tagId;
    });

    createReview.mutate(
      {
        product_id: productId,
        order_id: selectedOrderId,
        rating,
        content,
        images: imageUrl ? [imageUrl] : undefined,
        tags: tagLabels.length > 0 ? tagLabels : undefined,
      },
      {
        onSuccess: () => {
          setRating(5);
          setContent("");
          setSelectedTags([]);
          setSelectedOrderId("");
          removeImage();
          onSuccess?.();
        },
      }
    );
  };

  const maxPoints = pointSettings?.photoPoints || 1500;

  // Loading state
  if (isCheckingEligibility) {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-border p-6 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">구매 이력 확인 중...</span>
      </div>
    );
  }

  // Not logged in
  if (eligibilityData?.reason === "login") {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-border p-6">
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <AlertCircle className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">로그인이 필요합니다</p>
          <p className="text-xs text-muted-foreground mb-4">
            후기를 작성하려면 로그인해주세요.
          </p>
          <Button size="sm" onClick={() => navigate("/auth")}>
            로그인하기
          </Button>
        </div>
      </div>
    );
  }

  // No purchase - 구매 이력 자체가 없음
  if (eligibilityData?.reason === "no_purchase") {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-border p-6">
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-3">
            <ShoppingBag className="w-6 h-6 text-amber-600" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">구매한 고객만 리뷰를 남길 수 있습니다.</p>
          <p className="text-xs text-muted-foreground">
            이 상품을 구매하신 후 리뷰를 작성해주세요.
          </p>
        </div>
      </div>
    );
  }

  // Not delivered yet - 구매했지만 아직 배송 완료 전
  if (eligibilityData?.reason === "not_delivered") {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-border p-6">
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-3">
            <Truck className="w-6 h-6 text-blue-600" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">배송 완료 후에 정성스러운 후기를 남겨주세요!</p>
          <p className="text-xs text-muted-foreground">
            상품이 배송 완료 상태가 되면 후기를 작성하실 수 있습니다.
          </p>
        </div>
      </div>
    );
  }

  // Already reviewed all orders - 이미 리뷰 작성 완료
  if (eligibilityData?.reason === "already_reviewed") {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-border p-6">
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-green-600" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">이미 이 상품에 대한 리뷰를 작성하셨습니다.</p>
          <p className="text-xs text-muted-foreground">
            소중한 후기 감사합니다!
          </p>
        </div>
      </div>
    );
  }

  // Can write review
  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-background rounded-xl border border-border p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-green-600" />
          <h4 className="font-semibold text-foreground">실구매자 후기 작성</h4>
        </div>
        <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-full">
          <Camera className="w-3 h-3" />
          <span>포토 후기 시 최대 {maxPoints.toLocaleString()}원 적립!</span>
        </div>
      </div>

      {/* Order Selection */}
      {eligibilityData?.eligibleOrders && eligibilityData.eligibleOrders.length > 1 && (
        <div className="space-y-2">
          <Label>리뷰 작성할 주문 선택</Label>
          <Select value={selectedOrderId} onValueChange={setSelectedOrderId}>
            <SelectTrigger>
              <SelectValue placeholder="주문을 선택하세요" />
            </SelectTrigger>
            <SelectContent>
              {eligibilityData.eligibleOrders.map((order: any) => (
                <SelectItem key={order.id} value={order.id}>
                  주문번호: {order.order_number} ({new Date(order.created_at).toLocaleDateString()})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Star Rating */}
      <div className="space-y-2">
        <Label>별점</Label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="p-0.5"
            >
              <Star
                className={`w-7 h-7 transition-colors ${
                  star <= (hoverRating || rating)
                    ? "fill-amber-400 text-amber-400"
                    : "fill-gray-200 text-gray-200"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Quick Tags */}
      <div className="space-y-2">
        <Label>간편 선택 (선택사항)</Label>
        <div className="flex flex-wrap gap-2">
          {REVIEW_QUICK_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => handleTagToggle(tag.id)}
              className={`px-3 py-1.5 rounded-full text-sm transition-all flex items-center gap-1.5 ${
                selectedTags.includes(tag.id)
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              <span>{tag.icon}</span>
              <span>{tag.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-2">
        <Label htmlFor="content">후기 내용</Label>
        <Textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="상품에 대한 솔직한 후기를 남겨주세요."
          rows={4}
          maxLength={500}
        />
        <p className="text-xs text-muted-foreground text-right">{content.length}/500</p>
      </div>

      {/* Image Upload */}
      <div className="space-y-2">
        <Label>사진 첨부 (선택)</Label>
        {imagePreview ? (
          <div className="relative w-24 h-24">
            <img
              src={imagePreview}
              alt="미리보기"
              className="w-full h-full object-cover rounded-lg"
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center w-24 h-24 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
            <Camera className="w-6 h-6 text-muted-foreground" />
            <span className="text-xs text-muted-foreground mt-1">사진 추가</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        )}
        <p className="text-xs text-muted-foreground">
          사진 첨부 시 {pointSettings?.photoPoints?.toLocaleString() || "1,500"}원, 
          텍스트만 작성 시 {pointSettings?.textPoints?.toLocaleString() || "500"}원 적립
        </p>
      </div>

      <Button
        type="submit"
        disabled={createReview.isPending || isUploading}
        className="w-full"
      >
        {(createReview.isPending || isUploading) && (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        )}
        후기 등록하기
      </Button>
    </form>
  );
};

export default ReviewForm;
