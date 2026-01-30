import { useState, useMemo } from "react";
import { useProducts, type Product } from "@/hooks/useProducts";
import { useGroupBuyProductsWithParticipants, useUpdateGroupBuyParticipation } from "@/hooks/useGroupBuyParticipants";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Calendar, ImageIcon, Users, ExternalLink, AlertTriangle, CheckCircle, Banknote, Package, Copy } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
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

const AdminGroupBuy = () => {
  const { data: allProducts, isLoading } = useProducts();
  const { data: productsWithParticipants, isLoading: isLoadingParticipants } = useGroupBuyProductsWithParticipants();
  const updateParticipation = useUpdateGroupBuyParticipation();

  // products 테이블에서 is_group_buy = true인 상품만 필터링
  const groupBuyProducts = useMemo(() => {
    return allProducts?.filter((p) => p.is_group_buy === true) || [];
  }, [allProducts]);

  // 환불 심사 대상: 마감됨 + 목표 미달 + 결제완료 참여자 있음 (products 기반)
  const refundCandidates = useMemo(() => {
    return productsWithParticipants?.filter(
      (p) => p.isExpired && !p.isTargetMet && p.paidCount > 0
    ) || [];
  }, [productsWithParticipants]);

  const [activeMainTab, setActiveMainTab] = useState("list");
  const [statusFilter, setStatusFilter] = useState<"active" | "expired" | "all">("active");
  const [refundConfirmDialog, setRefundConfirmDialog] = useState<{
    open: boolean;
    participantId: string;
    refundAccount: {
      bankName: string | null;
      accountNumber: string | null;
      accountHolder: string | null;
    } | null;
  }>({ open: false, participantId: "", refundAccount: null });

  // Helper function - must be defined before useMemo hooks that use it
  const isExpired = (endDate: string | null) => {
    if (!endDate) return false;
    return new Date(endDate) < new Date();
  };

  // 상태별 필터링된 공구 상품
  const filteredGroupBuyProducts = useMemo(() => {
    if (statusFilter === "all") return groupBuyProducts;
    
    return groupBuyProducts.filter((product) => {
      const expired = isExpired(product.group_buy_end_date);
      if (statusFilter === "active") return !expired;
      if (statusFilter === "expired") return expired;
      return true;
    });
  }, [groupBuyProducts, statusFilter]);

  // 각 상태별 개수
  const statusCounts = useMemo(() => {
    const active = groupBuyProducts.filter((p) => !isExpired(p.group_buy_end_date)).length;
    const expired = groupBuyProducts.filter((p) => isExpired(p.group_buy_end_date)).length;
    return { active, expired, all: groupBuyProducts.length };
  }, [groupBuyProducts]);

  const getProgress = (current: number | null, target: number | null) => {
    if (!target || target === 0) return 0;
    return Math.min(100, Math.round(((current || 0) / target) * 100));
  };

  // 계좌 정보 복사
  const copyAccountInfo = (participant: any) => {
    const info = `${participant.refund_bank_name || ''} ${participant.refund_account_number || ''} ${participant.refund_account_holder || ''}`.trim();
    if (info) {
      navigator.clipboard.writeText(info);
      toast.success("계좌 정보가 복사되었습니다.");
    } else {
      toast.error("복사할 계좌 정보가 없습니다.");
    }
  };

  // 환불 확인 다이얼로그 열기
  const openRefundConfirm = (participant: any) => {
    setRefundConfirmDialog({
      open: true,
      participantId: participant.id,
      refundAccount: {
        bankName: participant.refund_bank_name,
        accountNumber: participant.refund_account_number,
        accountHolder: participant.refund_account_holder,
      },
    });
  };

  // 환불 처리 핸들러
  const handleRefund = async () => {
    try {
      await updateParticipation.mutateAsync({
        participantId: refundConfirmDialog.participantId,
        status: "refunded",
      });
      toast.success("환불 처리가 완료되었습니다.");
      setRefundConfirmDialog({ open: false, participantId: "", refundAccount: null });
    } catch (error: any) {
      toast.error("환불 처리 실패: " + error.message);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 md:gap-6">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-green-600" />
            공동구매 관리
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            공동구매 상품을 조회하고 관리합니다. 새 공동구매 등록은 <strong>상품 관리</strong>에서 '공동구매 상품' 옵션을 활성화해주세요.
          </p>
        </div>
        <Link to="/admin/products">
          <Button className="gap-2 h-9 md:h-10 text-sm shrink-0 bg-green-600 hover:bg-green-700">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            상품에서 공구 등록
          </Button>
        </Link>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeMainTab} onValueChange={setActiveMainTab}>
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="list" className="gap-2">
            <Package className="w-4 h-4" />
            공구 상품 목록
          </TabsTrigger>
          <TabsTrigger value="refund" className="gap-2">
            <Banknote className="w-4 h-4" />
            환불 심사
            {refundCandidates.length > 0 && (
              <Badge variant="destructive" className="ml-1 text-xs px-1.5">
                {refundCandidates.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* 공구 상품 목록 탭 */}
        <TabsContent value="list" className="mt-6">
          {/* 상태 필터 탭 */}
          <div className="flex gap-2 mb-4">
            <Button
              variant={statusFilter === "active" ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter("active")}
              className={statusFilter === "active" ? "bg-green-600 hover:bg-green-700" : ""}
            >
              진행 중 ({statusCounts.active})
            </Button>
            <Button
              variant={statusFilter === "expired" ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter("expired")}
              className={statusFilter === "expired" ? "bg-orange-600 hover:bg-orange-700" : ""}
            >
              마감 ({statusCounts.expired})
            </Button>
            <Button
              variant={statusFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter("all")}
            >
              전체 ({statusCounts.all})
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-12 md:py-20">
              <div className="w-8 h-8 md:w-10 md:h-10 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4" />
              <p className="text-sm text-muted-foreground">불러오는 중...</p>
            </div>
          ) : filteredGroupBuyProducts.length > 0 ? (
            <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="w-[80px] text-xs font-medium">이미지</TableHead>
                      <TableHead className="text-xs font-medium">상품명</TableHead>
                      <TableHead className="text-xs font-medium">기간</TableHead>
                      <TableHead className="text-xs font-medium">목표/현재</TableHead>
                      <TableHead className="text-xs font-medium">공구가</TableHead>
                      <TableHead className="text-xs font-medium">달성률</TableHead>
                      <TableHead className="text-xs font-medium">상태</TableHead>
                      <TableHead className="w-[80px] text-center text-xs font-medium">관리</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredGroupBuyProducts.map((product) => {
                      const expired = isExpired(product.group_buy_end_date);
                      const progress = getProgress(product.group_buy_current_participants, product.group_buy_target);

                      return (
                        <TableRow key={product.id} className="hover:bg-muted/20">
                          <TableCell className="py-3">
                            <div className="w-16 h-10 bg-muted rounded-lg overflow-hidden">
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
                          <TableCell className="py-3">
                            <div>
                              <p className="font-medium text-sm">{product.name}</p>
                              {product.brand && (
                                <p className="text-xs text-muted-foreground mt-0.5">{product.brand}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-3 text-sm text-muted-foreground">
                            {product.group_buy_start_date && product.group_buy_end_date ? (
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(product.group_buy_start_date).toLocaleDateString()} ~ {new Date(product.group_buy_end_date).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/50">상시 진행</span>
                            )}
                          </TableCell>
                          <TableCell className="py-3 text-sm">
                            <span className="text-green-600 font-medium">{product.group_buy_current_participants || 0}</span>
                            <span className="text-muted-foreground"> / {product.group_buy_target || "-"}</span>
                          </TableCell>
                          <TableCell className="py-3 text-sm font-medium text-green-600">
                            {product.group_buy_price ? `${product.group_buy_price.toLocaleString()}원` : "-"}
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center gap-2">
                              <Progress value={progress} className="h-2 w-16" />
                              <span className="text-xs text-muted-foreground">{progress}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-3">
                            {expired ? (
                              <Badge variant="destructive" className="text-xs">마감</Badge>
                            ) : product.is_active ? (
                              <Badge className="text-xs bg-green-600">진행중</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">비활성</Badge>
                            )}
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex justify-center gap-1">
                              <Button
                                variant="outline"
                                size="icon"
                                className="w-8 h-8"
                                onClick={() => window.open(`/group-buy/${product.id}`, '_blank')}
                                title="미리보기"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                              <Link to="/admin/products">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="w-8 h-8"
                                  title="상품 관리에서 편집"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-border/50">
                {filteredGroupBuyProducts.map((product) => {
                  const expired = isExpired(product.group_buy_end_date);
                  const progress = getProgress(product.group_buy_current_participants, product.group_buy_target);

                  return (
                    <div key={product.id} className="p-4 space-y-3">
                      <div className="flex gap-3">
                        <div className="w-20 h-14 bg-muted rounded-lg overflow-hidden flex-shrink-0">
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
                          <div className="flex items-center gap-2 mb-1">
                            {expired ? (
                              <Badge variant="destructive" className="text-[10px] px-1.5">마감</Badge>
                            ) : product.is_active ? (
                              <Badge className="text-[10px] px-1.5 bg-green-600">진행중</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] px-1.5">비활성</Badge>
                            )}
                            <span className="text-xs text-muted-foreground">{progress}% 달성</span>
                          </div>
                          <p className="font-medium text-sm truncate">{product.name}</p>
                          {product.group_buy_price && (
                            <p className="text-xs text-green-600 font-medium mt-0.5">
                              공구가: {product.group_buy_price.toLocaleString()}원
                            </p>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8 shrink-0"
                          onClick={() => window.open(`/group-buy/${product.id}`, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </div>
                      {product.group_buy_start_date && product.group_buy_end_date && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(product.group_buy_start_date).toLocaleDateString()} ~ {new Date(product.group_buy_end_date).toLocaleDateString()}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <Progress value={progress} className="h-1.5 flex-1" />
                        <span className="text-xs text-muted-foreground">
                          {product.group_buy_current_participants || 0}/{product.group_buy_target || 0}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
              <Package className="w-12 h-12 md:w-16 md:h-16 text-green-500/50 mx-auto mb-3 md:mb-4" />
              <p className="text-base md:text-lg font-medium text-muted-foreground">공동구매 상품이 없습니다</p>
              <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
                상품 관리에서 '공동구매 상품' 옵션을 활성화하여 등록하세요
              </p>
              <Link to="/admin/products">
                <Button className="gap-2 h-9 md:h-10 text-sm bg-green-600 hover:bg-green-700">
                  <Plus className="w-4 h-4 md:w-5 md:h-5" />
                  상품 관리로 이동
                </Button>
              </Link>
            </div>
          )}
        </TabsContent>

        {/* 환불 심사 탭 */}
        <TabsContent value="refund" className="mt-6">
          {isLoadingParticipants ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">불러오는 중...</p>
            </div>
          ) : refundCandidates.length > 0 ? (
            <div className="space-y-4">
              {refundCandidates.map((product) => {
                const progress = product.targetQuantity 
                  ? Math.round((product.paidCount / product.targetQuantity) * 100) 
                  : 0;
                
                return (
                  <div key={product.id} className="bg-background border border-border rounded-xl p-4 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-14 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="destructive" className="text-xs">목표 미달</Badge>
                          <Badge variant="outline" className="text-xs">공구 마감</Badge>
                        </div>
                        <h3 className="font-medium text-foreground">{product.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          목표: {product.targetQuantity}개 / 달성: {product.paidCount}개 ({progress}%)
                        </p>
                      </div>
                    </div>

                    {/* 달성률 바 */}
                    <div className="space-y-2">
                      <Progress value={progress} className="h-2" />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>환불 대상: {product.paidCount}명</span>
                        <span>환불 완료: {product.refundedCount}명</span>
                      </div>
                    </div>

                    {/* 참여자 목록 */}
                    {product.participants && product.participants.filter((p: any) => p.status === 'paid').length > 0 && (
                      <div className="border-t pt-4">
                        <h4 className="text-sm font-medium mb-3 flex items-center gap-2 text-foreground">
                          <AlertTriangle className="w-4 h-4 text-orange-500" />
                          환불 대기 참여자 ({product.participants.filter((p: any) => p.status === 'paid').length}명)
                        </h4>
                        <div className="space-y-3">
                          {product.participants.filter((p: any) => p.status === 'paid').map((participant: any) => (
                            <div key={participant.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-sm font-medium text-foreground">주문 ID: {participant.order_id?.slice(0, 8) || 'N/A'}</p>
                                  <p className="text-xs text-muted-foreground">수량: {participant.quantity}개 · {new Date(participant.created_at).toLocaleDateString()}</p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1 text-orange-600 border-orange-200 hover:bg-orange-50"
                                  onClick={() => openRefundConfirm(participant)}
                                  disabled={updateParticipation.isPending}
                                >
                                  <Banknote className="w-3 h-3" />
                                  환불 처리
                                </Button>
                              </div>
                              
                              {/* 환불 계좌 정보 표시 */}
                              {(participant.refund_bank_name || participant.refund_account_number) ? (
                                <div className="flex items-center gap-2 p-2 bg-orange-50 dark:bg-orange-950/20 rounded border border-orange-200 dark:border-orange-800">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs text-muted-foreground">환불 계좌</p>
                                    <p className="text-sm font-medium text-foreground truncate">
                                      {participant.refund_bank_name} {participant.refund_account_number} ({participant.refund_account_holder})
                                    </p>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2 gap-1 text-xs"
                                    onClick={() => copyAccountInfo(participant)}
                                  >
                                    <Copy className="w-3 h-3" />
                                    복사
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">환불 계좌 정보 없음</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 환불 완료 참여자 */}
                    {product.participants && product.participants.filter((p: any) => p.status === 'refunded').length > 0 && (
                      <div className="border-t pt-4">
                        <h4 className="text-sm font-medium mb-3 flex items-center gap-2 text-green-600">
                          <CheckCircle className="w-4 h-4" />
                          환불 완료 ({product.participants.filter((p: any) => p.status === 'refunded').length}명)
                        </h4>
                        <div className="space-y-2">
                          {product.participants.filter((p: any) => p.status === 'refunded').map((participant: any) => (
                            <div key={participant.id} className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                              <div>
                                <p className="text-sm font-medium text-foreground">주문 ID: {participant.order_id?.slice(0, 8) || 'N/A'}</p>
                                <p className="text-xs text-muted-foreground">수량: {participant.quantity}개</p>
                              </div>
                              <Badge variant="secondary" className="bg-green-100 text-green-700">환불 완료</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
              <CheckCircle className="w-12 h-12 md:w-16 md:h-16 text-green-500/50 mx-auto mb-3 md:mb-4" />
              <p className="text-base md:text-lg font-medium text-muted-foreground">환불 심사 대상이 없습니다</p>
              <p className="text-sm text-muted-foreground mt-1">
                모든 공동구매가 정상 진행 중이거나 목표를 달성했습니다
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* 환불 확인 다이얼로그 */}
      <AlertDialog open={refundConfirmDialog.open} onOpenChange={(open) => !open && setRefundConfirmDialog({ open: false, participantId: "", refundAccount: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Banknote className="w-5 h-5 text-orange-500" />
              환불 처리 확인
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>무통장 입금 환불은 직접 송금이 필요합니다.</p>
              
              {refundConfirmDialog.refundAccount?.bankName ? (
                <div className="p-3 bg-muted rounded-lg text-left">
                  <p className="text-xs text-muted-foreground mb-1">환불 계좌</p>
                  <p className="font-medium text-foreground">
                    {refundConfirmDialog.refundAccount.bankName} {refundConfirmDialog.refundAccount.accountNumber}
                  </p>
                  <p className="text-sm text-foreground">
                    예금주: {refundConfirmDialog.refundAccount.accountHolder}
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-destructive/10 rounded-lg text-left">
                  <p className="text-sm text-destructive">⚠️ 환불 계좌 정보가 없습니다. 고객에게 연락하여 계좌를 확인하세요.</p>
                </div>
              )}
              
              <p className="font-medium text-foreground">직접 송금을 완료하셨습니까?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRefund}
              className="bg-orange-600 hover:bg-orange-700"
              disabled={updateParticipation.isPending}
            >
              {updateParticipation.isPending ? "처리 중..." : "네, 송금 완료했습니다"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminGroupBuy;
