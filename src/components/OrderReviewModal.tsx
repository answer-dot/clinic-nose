import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, Camera, X, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAdultVerificationDB } from "@/hooks/useAdultVerificationDB";

export const REVIEW_QUICK_TAGS = [
  { id: "delivery", label: "배송 만족" },
  { id: "repurchase", label: "재구매 의사" },
  { id: "packaging", label: "포장 완벽" },
  { id: "value", label: "가성비 최고" },
  { id: "expiry", label: "유통기한 넉넉" },
];

interface OrderReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: {
    id: string;
    order_number: string;
    product_id: string | null;
    product_name: string | null;
    product_image: string | null;
    is_adult_product?: boolean;
    status?: string; // 주문 상태 추가
  };
  onSuccess?: () => void;
}

const OrderReviewModal = ({ isOpen, onClose, order, onSuccess }: OrderReviewModalProps) => {
  const queryClient = useQueryClient();
  const { isAdultVerified, isLoading: isLoadingAdult } = useAdultVerificationDB();
  
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setRating(5);
      setContent("");
      setSelectedTags([]);
      setImageFile(null);
      setImagePreview(null);
    }
  }, [isOpen]);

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

    if (!order.product_id) {
      toast.error("상품 정보가 없습니다.");
      return;
    }

    if (!content.trim()) {
      toast.error("후기 내용을 입력해주세요.");
      return;
    }

    // 🚨 핵심: 모달에서도 주문 상태 재확인 (API 레벨 방어)
    // order.status가 전달되지 않은 경우 DB에서 직접 확인
    const { data: orderData, error: orderFetchError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", order.id)
      .maybeSingle();
    
    if (orderFetchError || !orderData) {
      toast.error("주문 정보를 확인할 수 없습니다.");
      return;
    }
    
    const allowedStatuses = ["delivered", "completed"];
    if (!allowedStatuses.includes(orderData.status)) {
      toast.error("배송 완료 후에 정성스러운 후기를 남겨주세요!");
      return;
    }

    // 성인 상품인 경우 성인인증 확인
    if (order.is_adult_product && !isAdultVerified) {
      toast.error("성인 상품 후기 작성은 성인인증이 필요합니다.");
      return;
    }

    setIsSubmitting(true);

    try {
      // product_id가 실제로 존재하는지 먼저 확인
      const { data: productExists, error: productError } = await supabase
        .from("products")
        .select("id")
        .eq("id", order.product_id)
        .maybeSingle();

      if (productError) throw productError;
      
      if (!productExists) {
        toast.error("상품이 존재하지 않아 후기를 작성할 수 없습니다. 관리자에게 문의해주세요.");
        return;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("로그인이 필요합니다.");
        return;
      }

      let imageUrl: string | undefined;

      // Upload image if exists
      if (imageFile) {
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
      }

      // Convert tag IDs to labels
      const tagLabels = selectedTags.map(tagId => {
        const tag = REVIEW_QUICK_TAGS.find(t => t.id === tagId);
        return tag?.label || tagId;
      });

      // Check if already reviewed
      const { data: existingReview } = await supabase
        .from("reviews")
        .select("id")
        .eq("order_id", order.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingReview) {
        toast.error("이미 해당 주문에 대한 리뷰를 작성하셨습니다.");
        return;
      }

      // Insert review
      const { error: reviewError } = await supabase
        .from("reviews")
        .insert({
          product_id: order.product_id,
          order_id: order.id,
          user_id: user.id,
          rating,
          content: content.trim(),
          images: imageUrl ? [imageUrl] : null,
          tags: tagLabels.length > 0 ? tagLabels : null,
        });

      if (reviewError) throw reviewError;

      toast.success("후기가 작성되었습니다!");
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["reviews", order.product_id] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-reviews"] });
      
      onSuccess?.();
      onClose();
    } catch (error: any) {
      toast.error("후기 작성 실패: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-green-600" />
            후기 작성
          </DialogTitle>
        </DialogHeader>

        {/* 성인 상품 경고 */}
        {order.is_adult_product && !isAdultVerified && !isLoadingAdult && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-amber-800 dark:text-amber-200">성인인증이 필요합니다</p>
              <p className="text-amber-700 dark:text-amber-300 text-xs mt-0.5">
                성인 상품 후기 작성은 성인인증 후 가능합니다.
              </p>
            </div>
          </div>
        )}

        {/* Product Info */}
        <div className="flex gap-3 p-3 bg-muted/50 rounded-lg">
          {order.product_image ? (
            <img 
              src={order.product_image} 
              alt={order.product_name || "상품"}
              className="w-16 h-16 object-cover rounded-lg"
            />
          ) : (
            <div className="w-16 h-16 bg-muted rounded-lg" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm line-clamp-2">{order.product_name || "상품"}</p>
            <p className="text-xs text-muted-foreground mt-1">주문번호: {order.order_number}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Star Rating */}
          <div className="space-y-3">
            <Label>별점</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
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
          <div className="space-y-3">
            <Label>간편 선택 (선택사항)</Label>
            <div className="flex flex-wrap gap-2">
              {REVIEW_QUICK_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleTagToggle(tag.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    selectedTags.includes(tag.id)
                      ? "bg-primary text-primary-foreground"
                      : "bg-gray-100 dark:bg-gray-800 text-muted-foreground hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="space-y-3">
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
          <div className="space-y-3">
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
              포토 후기 작성 시 추가 포인트 적립!
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              취소
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || (order.is_adult_product && !isAdultVerified)}
              className="flex-1"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              후기 등록
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default OrderReviewModal;
