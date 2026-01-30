import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isAdminSessionValid } from "@/hooks/useAdminOperations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Search, Trash2, Gift, Star, ImageIcon, X, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface ReviewWithDetails {
  id: string;
  product_id: string | null;
  order_id: string | null;
  user_id: string;
  rating: number;
  content: string | null;
  images: string[] | null;
  tags: string[] | null;
  is_active: boolean | null;
  points_awarded: number | null;
  created_at: string;
  updated_at: string;
  product_name?: string;
  author_name?: string;
  author_email?: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const AdminReviews = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [pointsFilter, setPointsFilter] = useState<string>("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ReviewWithDetails | null>(null);

  // Fetch reviews with product and user info
  const { data: reviews, isLoading } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async (): Promise<ReviewWithDetails[]> => {
      const { data: reviewsData, error: reviewsError } = await supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

      if (reviewsError) throw reviewsError;

      if (!reviewsData || reviewsData.length === 0) return [];

      const productIds = [...new Set(reviewsData.map(r => r.product_id).filter(Boolean))] as string[];
      const userIds = [...new Set(reviewsData.map(r => r.user_id))];

      const { data: productsData } = await supabase
        .from("products")
        .select("id, name")
        .in("id", productIds);

      const productMap = new Map(productsData?.map(p => [p.id, p.name]) || []);

      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, name, email")
        .in("user_id", userIds);

      const profileMap = new Map(
        profilesData?.map(p => [p.user_id, { name: p.name, email: p.email }]) || []
      );

      return reviewsData.map(review => ({
        ...review,
        product_name: review.product_id ? productMap.get(review.product_id) || "[삭제된 상품]" : "-",
        author_name: profileMap.get(review.user_id)?.name || "-",
        author_email: profileMap.get(review.user_id)?.email || "-",
      }));
    },
    staleTime: 0,
  });

  // Award points mutation
  const awardPointsMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      const adminSession = localStorage.getItem("admin_session");
      if (!adminSession || !isAdminSessionValid()) {
        throw new Error("관리자 인증이 필요합니다");
      }

      const review = reviews?.find(r => r.id === reviewId);
      const hasImage = review?.images && review.images.length > 0;

      const response = await fetch(`${SUPABASE_URL}/functions/v1/award-review-points`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-session": adminSession,
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ review_id: reviewId, has_image: hasImage }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "포인트 지급 실패");
      }

      return result;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      // Update selected review if modal is open
      if (selectedReview) {
        const updatedReview = reviews?.find(r => r.id === selectedReview.id);
        if (updatedReview) {
          setSelectedReview({ ...updatedReview, points_awarded: data.points_awarded || 100 });
        }
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Delete review mutation
  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      const { error } = await supabase
        .from("reviews")
        .delete()
        .eq("id", reviewId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("후기가 삭제되었습니다");
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      setDeleteDialogOpen(false);
      setSelectedReviewId(null);
      setDetailModalOpen(false);
      setSelectedReview(null);
    },
    onError: (error: Error) => {
      toast.error("삭제 실패: " + error.message);
    },
  });

  // Filtered reviews
  const filteredReviews = useMemo(() => {
    if (!reviews) return [];

    return reviews.filter((review) => {
      if (pointsFilter === "pending" && (review.points_awarded ?? 0) > 0) return false;
      if (pointsFilter === "awarded" && (review.points_awarded ?? 0) === 0) return false;

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesProduct = review.product_name?.toLowerCase().includes(query);
        const matchesAuthor = review.author_name?.toLowerCase().includes(query);
        const matchesContent = review.content?.toLowerCase().includes(query);
        if (!matchesProduct && !matchesAuthor && !matchesContent) return false;
      }

      return true;
    });
  }, [reviews, searchQuery, pointsFilter]);

  const handleDeleteClick = (reviewId: string) => {
    setSelectedReviewId(reviewId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedReviewId) {
      deleteReviewMutation.mutate(selectedReviewId);
    }
  };

  const openDetailModal = (review: ReviewWithDetails) => {
    setSelectedReview(review);
    setDetailModalOpen(true);
  };

  // Mask author name
  const maskName = (name: string) => {
    if (!name || name === "-") return "-";
    if (name.length <= 2) return name[0] + "*";
    return name[0] + "*".repeat(name.length - 2) + name[name.length - 1];
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-16 bg-muted rounded" />
          <div className="h-16 bg-muted rounded" />
          <div className="h-16 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">후기 관리</h1>
        <Badge variant="outline" className="text-xs">
          미지급 {reviews?.filter(r => (r.points_awarded ?? 0) === 0).length || 0}개
        </Badge>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        <Select value={pointsFilter} onValueChange={setPointsFilter}>
          <SelectTrigger className="w-[100px] h-10">
            <SelectValue placeholder="상태" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="pending">미지급</SelectItem>
            <SelectItem value="awarded">지급</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List View */}
      <div className="space-y-2">
        {filteredReviews.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground bg-muted/30 rounded-lg">
            후기가 없습니다
          </div>
        ) : (
          filteredReviews.map((review) => (
            <div
              key={review.id}
              onClick={() => openDetailModal(review)}
              className="bg-card border rounded-lg p-3 cursor-pointer hover:bg-muted/50 active:bg-muted transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {/* Date */}
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(review.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}
                  </p>
                  
                  {/* Product Name */}
                  <p className="font-medium truncate text-sm mt-0.5">
                    {review.product_name}
                  </p>
                  
                  {/* Author & Status Row */}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">
                      {maskName(review.author_name || "")}
                    </span>
                    
                    {review.images && review.images.length > 0 && (
                      <div className="flex items-center gap-0.5 text-primary">
                        <ImageIcon className="w-3 h-3" />
                        <span className="text-xs">{review.images.length}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      <span className="text-xs">{review.rating}</span>
                    </div>
                  </div>
                </div>

                {/* Status Badge & Arrow */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {(review.points_awarded ?? 0) > 0 ? (
                    <Badge variant="default" className="bg-green-600 text-xs px-2 py-0.5">
                      지급완료
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-orange-600 border-orange-600 text-xs px-2 py-0.5">
                      미지급
                    </Badge>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detail Modal */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-[95vw] w-full sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg">후기 상세</DialogTitle>
          </DialogHeader>
          
          {selectedReview && (
            <div className="space-y-4">
              {/* Meta Info */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">작성일</span>
                  <span>{format(new Date(selectedReview.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">상품</span>
                  <span className="text-right max-w-[60%] truncate">{selectedReview.product_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">작성자</span>
                  <span>{maskName(selectedReview.author_name || "")}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">평점</span>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < selectedReview.rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-muted"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">적립금</span>
                  {(selectedReview.points_awarded ?? 0) > 0 ? (
                    <Badge variant="default" className="bg-green-600">
                      {selectedReview.points_awarded?.toLocaleString()}원 지급완료
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-orange-600 border-orange-600">
                      미지급
                    </Badge>
                  )}
                </div>
              </div>

              {/* Tags */}
              {selectedReview.tags && selectedReview.tags.length > 0 && (
                <div className="flex gap-1 flex-wrap">
                  {selectedReview.tags.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Content */}
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {selectedReview.content || "(내용 없음)"}
                </p>
              </div>

              {/* Images */}
              {selectedReview.images && selectedReview.images.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">첨부 사진 ({selectedReview.images.length})</p>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedReview.images.map((img, i) => (
                      <a
                        key={i}
                        href={img}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aspect-square rounded-lg overflow-hidden border"
                      >
                        <img
                          src={img}
                          alt={`후기 사진 ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                {(selectedReview.points_awarded ?? 0) === 0 && (
                  <Button
                    onClick={() => awardPointsMutation.mutate(selectedReview.id)}
                    disabled={awardPointsMutation.isPending}
                    className="flex-1"
                  >
                    <Gift className="w-4 h-4 mr-2" />
                    적립금 지급
                  </Button>
                )}
                <Button
                  variant="destructive"
                  onClick={() => handleDeleteClick(selectedReview.id)}
                  className={(selectedReview.points_awarded ?? 0) === 0 ? "" : "flex-1"}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  삭제
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>후기 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말 이 후기를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminReviews;
