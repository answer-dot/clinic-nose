import { useState, useMemo, useEffect } from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { 
  Users, Search, Mail, Gift, ShoppingBag, Trash2, 
  ChevronDown, ChevronUp, TicketPlus, AlertCircle, RefreshCw
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useMembers, 
  useMemberCoupons, 
  useDeleteMember, 
  useIssueMemberCoupon,
  MemberWithStats 
} from "@/hooks/useMembers";

const AdminMembers = () => {
  const { data: members, isLoading, refetch } = useMembers();
  const queryClient = useQueryClient();
  const deleteMember = useDeleteMember();
  const issueCoupon = useIssueMemberCoupon();

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MemberWithStats | null>(null);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponTarget, setCouponTarget] = useState<MemberWithStats | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [couponForm, setCouponForm] = useState({
    name: "특별 할인 쿠폰",
    amount: 3000,
    validityDays: 30,
  });

  // Real-time subscription for profiles
  useEffect(() => {
    const channel = supabase
      .channel('admin-members-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        () => {
          // Refetch members when profiles change
          queryClient.invalidateQueries({ queryKey: ["admin-members"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Sync existing auth users to profiles
  const handleSyncProfiles = async () => {
    setIsSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-profiles');
      
      if (error) throw error;

      toast({
        title: "동기화 완료",
        description: `${data.synced}명의 회원 프로필이 생성되었습니다. (총 ${data.total}명)`,
      });
      
      // Refetch members
      refetch();
    } catch (error: any) {
      toast({
        title: "동기화 실패",
        description: error.message || "회원 동기화 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Filter members
  const filteredMembers = useMemo(() => {
    if (!members) return [];
    if (!searchQuery) return members;

    const query = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        m.email?.toLowerCase().includes(query) ||
        m.name?.toLowerCase().includes(query)
    );
  }, [members, searchQuery]);

  // Toggle member detail
  const toggleDetail = (userId: string) => {
    setExpandedUserId(expandedUserId === userId ? null : userId);
  };

  // Handle delete with optimistic update
  const handleDelete = async () => {
    if (!deleteTarget) return;
    const targetEmail = deleteTarget.email;
    const targetUserId = deleteTarget.user_id;
    
    // Close dialog immediately
    setDeleteTarget(null);
    
    // Optimistic update - remove from UI immediately
    queryClient.setQueryData<MemberWithStats[]>(["admin-members"], (old) => {
      if (!old) return [];
      return old.filter((m) => m.user_id !== targetUserId);
    });
    
    try {
      await deleteMember.mutateAsync(targetUserId);
      toast({
        title: "삭제되었습니다",
        description: `${targetEmail} 계정이 완전히 삭제되었습니다.`,
      });
      // Force refetch to ensure data consistency
      refetch();
    } catch (error: any) {
      // Revert optimistic update on error
      refetch();
      toast({
        title: "삭제 실패",
        description: error?.message || "회원 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  // Handle issue coupon
  const handleIssueCoupon = async () => {
    if (!couponTarget) return;
    try {
      await issueCoupon.mutateAsync({
        userId: couponTarget.user_id,
        couponName: couponForm.name,
        discountAmount: couponForm.amount,
        validityDays: couponForm.validityDays,
      });
      toast({
        title: "쿠폰 발급 완료",
        description: `${couponTarget.email}에게 ${couponForm.amount.toLocaleString()}원 쿠폰이 발급되었습니다.`,
      });
      setCouponModalOpen(false);
      setCouponTarget(null);
    } catch (error) {
      toast({
        title: "발급 실패",
        description: "쿠폰 발급 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const openCouponModal = (member: MemberWithStats) => {
    setCouponTarget(member);
    setCouponModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6" />
            회원 관리
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            총 {members?.length || 0}명의 회원
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleSyncProfiles}
          disabled={isSyncing}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "동기화 중..." : "기존 회원 동기화"}
        </Button>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="이메일 또는 이름으로 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Members Table - Desktop */}
      <div className="hidden lg:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-medium">이메일</TableHead>
                  <TableHead className="text-xs font-medium">이름</TableHead>
                  <TableHead className="text-xs font-medium">가입일</TableHead>
                  <TableHead className="text-xs font-medium">로그인</TableHead>
                  <TableHead className="text-xs font-medium text-center">쿠폰</TableHead>
                  <TableHead className="text-xs font-medium text-right">총 주문</TableHead>
                  <TableHead className="text-xs font-medium w-[160px]">작업</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    isExpanded={expandedUserId === member.user_id}
                    onToggleDetail={() => toggleDetail(member.user_id)}
                    onDelete={() => setDeleteTarget(member)}
                    onIssueCoupon={() => openCouponModal(member)}
                  />
                ))}
                {filteredMembers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      검색 결과가 없습니다.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Members Cards - Mobile */}
      <div className="lg:hidden space-y-3">
        {filteredMembers.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            isExpanded={expandedUserId === member.user_id}
            onToggleDetail={() => toggleDetail(member.user_id)}
            onDelete={() => setDeleteTarget(member)}
            onIssueCoupon={() => openCouponModal(member)}
          />
        ))}
        {filteredMembers.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              검색 결과가 없습니다.
            </CardContent>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              회원 삭제
            </AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.email}</strong> 계정을 삭제하시겠습니까?
              <br />
              <span className="text-destructive">
                이 작업은 되돌릴 수 없습니다.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Issue Coupon Modal */}
      <Dialog open={couponModalOpen} onOpenChange={setCouponModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>수동 쿠폰 발급</DialogTitle>
            <DialogDescription>
              {couponTarget?.email}에게 쿠폰을 발급합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="coupon-name">쿠폰명</Label>
              <Input
                id="coupon-name"
                value={couponForm.name}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, name: e.target.value })
                }
                placeholder="특별 할인 쿠폰"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="coupon-amount">할인 금액 (원)</Label>
              <Input
                id="coupon-amount"
                type="number"
                value={couponForm.amount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, amount: Number(e.target.value) })
                }
                placeholder="3000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="coupon-validity">유효 기간 (일)</Label>
              <Input
                id="coupon-validity"
                type="number"
                value={couponForm.validityDays}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    validityDays: Number(e.target.value),
                  })
                }
                placeholder="30"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCouponModalOpen(false)}>
              취소
            </Button>
            <Button onClick={handleIssueCoupon} disabled={issueCoupon.isPending}>
              {issueCoupon.isPending ? "발급 중..." : "쿠폰 발급"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Member Table Row Component
const MemberRow = ({
  member,
  isExpanded,
  onToggleDetail,
  onDelete,
  onIssueCoupon,
}: {
  member: MemberWithStats;
  isExpanded: boolean;
  onToggleDetail: () => void;
  onDelete: () => void;
  onIssueCoupon: () => void;
}) => {
  const { data: coupons } = useMemberCoupons(isExpanded ? member.user_id : "");

  return (
    <>
      <TableRow className="hover:bg-muted/20">
        <TableCell className="font-medium text-sm">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <span className="truncate max-w-[200px]">{member.email}</span>
          </div>
        </TableCell>
        <TableCell className="text-sm">{member.name || "-"}</TableCell>
        <TableCell className="text-xs text-muted-foreground">
          {format(new Date(member.created_at), "yyyy.MM.dd", { locale: ko })}
        </TableCell>
        <TableCell>
          <Badge variant={member.loginMethod === "google" ? "secondary" : "outline"}>
            {member.loginMethod === "google" ? "Google" : "Email"}
          </Badge>
        </TableCell>
        <TableCell className="text-center">
          <Badge variant="outline" className="gap-1">
            <Gift className="w-3 h-3" />
            {member.couponCount}
          </Badge>
        </TableCell>
        <TableCell className="text-right font-bold text-sm">
          {member.totalOrderAmount.toLocaleString()}원
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleDetail}
              className="h-8 px-2"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onIssueCoupon}
              className="h-8 px-2 text-primary"
            >
              <TicketPlus className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="h-8 px-2 text-destructive hover:text-destructive"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
      {isExpanded && (
        <TableRow>
          <TableCell colSpan={7} className="bg-muted/20 p-4">
            <MemberCouponList coupons={coupons || []} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
};

// Member Card Component (Mobile)
const MemberCard = ({
  member,
  isExpanded,
  onToggleDetail,
  onDelete,
  onIssueCoupon,
}: {
  member: MemberWithStats;
  isExpanded: boolean;
  onToggleDetail: () => void;
  onDelete: () => void;
  onIssueCoupon: () => void;
}) => {
  const { data: coupons } = useMemberCoupons(isExpanded ? member.user_id : "");

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-medium truncate">
              {member.email}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {member.name || "이름 없음"} · {format(new Date(member.created_at), "yyyy.MM.dd", { locale: ko })}
            </p>
          </div>
          <Badge variant={member.loginMethod === "google" ? "secondary" : "outline"} className="flex-shrink-0">
            {member.loginMethod === "google" ? "Google" : "Email"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-sm">
              <Gift className="w-4 h-4 text-muted-foreground" />
              <span>{member.couponCount}장</span>
            </div>
            <div className="flex items-center gap-1 text-sm">
              <ShoppingBag className="w-4 h-4 text-muted-foreground" />
              <span>{member.totalOrderAmount.toLocaleString()}원</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleDetail}
            className="flex-1"
          >
            {isExpanded ? "접기" : "쿠폰 상세"}
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 ml-1" />
            ) : (
              <ChevronDown className="w-4 h-4 ml-1" />
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={onIssueCoupon}>
            <TicketPlus className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
        {isExpanded && (
          <div className="mt-4 pt-4 border-t">
            <MemberCouponList coupons={coupons || []} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Member Coupon List Component
const MemberCouponList = ({ coupons }: { coupons: any[] }) => {
  if (coupons.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-2">
        보유 쿠폰이 없습니다.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium mb-2">보유 쿠폰 목록</p>
      {coupons.map((coupon) => (
        <div
          key={coupon.id}
          className="flex items-center justify-between bg-background rounded-lg p-3 border"
        >
          <div>
            <p className="text-sm font-medium">{coupon.coupon_name}</p>
            <p className="text-xs text-muted-foreground">
              {coupon.discount_amount.toLocaleString()}원 할인
              {coupon.expires_at && (
                <> · ~{format(new Date(coupon.expires_at), "MM.dd")} 만료</>
              )}
            </p>
          </div>
          <Badge variant={coupon.is_used ? "secondary" : "default"}>
            {coupon.is_used ? "사용완료" : "미사용"}
          </Badge>
        </div>
      ))}
    </div>
  );
};

export default AdminMembers;
