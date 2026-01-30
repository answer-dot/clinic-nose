import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { ArrowLeft, MessageSquare, Clock, CheckCircle2, ChevronRight, X, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Inquiry } from "@/hooks/useInquiries";

const STATUS_CONFIG = {
  pending: { label: "답변 대기", color: "bg-orange-500 text-white", icon: Clock },
  in_progress: { label: "처리중", color: "bg-blue-500 text-white", icon: MessageSquare },
  resolved: { label: "답변 완료", color: "bg-green-500 text-white", icon: CheckCircle2 },
  closed: { label: "종료", color: "bg-gray-400 text-white", icon: CheckCircle2 },
};

const MyInquiries = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);

  // 본인 문의만 조회
  const { data: myInquiries = [], isLoading } = useQuery({
    queryKey: ["my-inquiries", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from("inquiries")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Inquiry[];
    },
    enabled: !!user?.id,
  });

  // 실시간 구독 - 본인 문의 업데이트 감지
  useEffect(() => {
    if (!user?.id) return;

    console.log('[MyInquiries] Setting up realtime subscription for user:', user.id);

    const channel = supabase
      .channel('my-inquiries-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'inquiries',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('[MyInquiries] Realtime update:', payload);
          // 캐시 무효화로 즉시 반영
          queryClient.invalidateQueries({ queryKey: ["my-inquiries", user.id] });
          
          // 현재 열린 상세보기 업데이트
          if (selectedInquiry && payload.new && (payload.new as Inquiry).id === selectedInquiry.id) {
            setSelectedInquiry(payload.new as Inquiry);
          }
        }
      )
      .subscribe((status) => {
        console.log('[MyInquiries] Subscription status:', status);
      });

    return () => {
      console.log('[MyInquiries] Cleaning up subscription');
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient, selectedInquiry]);

  // 비로그인 시 로그인 페이지로
  if (!authLoading && !user) {
    return (
      <div className="min-h-full bg-background flex flex-col items-center justify-center p-6">
        <MessageSquare className="w-12 h-12 text-muted-foreground mb-4" />
        <h2 className="text-lg font-bold mb-2">로그인이 필요합니다</h2>
        <p className="text-sm text-muted-foreground mb-4 text-center">
          문의 내역을 확인하려면 로그인해주세요.
        </p>
        <Button onClick={() => navigate("/auth")}>로그인하기</Button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">1:1 문의 내역</h1>
        </div>
      </header>

      <main className="p-4">
        {isLoading || authLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />
            ))}
          </div>
        ) : myInquiries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <MessageCircle className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">문의 내역이 없습니다</h3>
            <p className="text-sm text-muted-foreground mb-6">
              궁금한 점이 있으시면 1:1 문의를 남겨주세요.
            </p>
            <Button onClick={() => navigate("/inquiry")}>
              문의하기
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {myInquiries.map((inquiry) => {
              const StatusIcon = STATUS_CONFIG[inquiry.status]?.icon || Clock;
              const statusConfig = STATUS_CONFIG[inquiry.status] || STATUS_CONFIG.pending;
              
              return (
                <button
                  key={inquiry.id}
                  onClick={() => setSelectedInquiry(inquiry)}
                  className="w-full bg-card border border-border rounded-xl p-4 text-left hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={`${statusConfig.color} text-[10px] px-2 py-0.5`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </div>
                      <h3 className="font-medium text-foreground truncate">
                        {inquiry.subject}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(inquiry.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* 문의 상세 팝업 */}
      <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
        <DialogContent className="max-w-[calc(100%-32px)] sm:max-w-lg mx-auto rounded-2xl max-h-[85vh] overflow-y-auto">
          {selectedInquiry && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  <MessageSquare className="w-5 h-5" />
                  문의 상세
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 mt-4">
                {/* 상태 배지 */}
                <div className="flex items-center gap-2">
                  <Badge className={`${STATUS_CONFIG[selectedInquiry.status]?.color || STATUS_CONFIG.pending.color}`}>
                    {(() => {
                      const StatusIcon = STATUS_CONFIG[selectedInquiry.status]?.icon || Clock;
                      return <StatusIcon className="w-3 h-3 mr-1" />;
                    })()}
                    {STATUS_CONFIG[selectedInquiry.status]?.label || "대기중"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(selectedInquiry.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}
                  </span>
                </div>

                {/* 문의 제목 */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">제목</p>
                  <p className="font-semibold text-foreground">{selectedInquiry.subject}</p>
                </div>

                {/* 문의 내용 */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">문의 내용</p>
                  <div className="p-3 bg-muted/50 rounded-lg text-sm whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </div>
                </div>

                {/* 답변 영역 */}
                <div className="border-t pt-4">
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" />
                    관리자 답변
                  </p>
                  
                  {selectedInquiry.status === "resolved" || selectedInquiry.status === "closed" ? (
                    <div className="space-y-2">
                      <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
                        <p className="text-sm whitespace-pre-wrap text-foreground">
                          {selectedInquiry.admin_notes || "답변 내용이 없습니다."}
                        </p>
                      </div>
                      {selectedInquiry.replied_at && (
                        <p className="text-xs text-muted-foreground text-right">
                          {format(new Date(selectedInquiry.replied_at), "yyyy.MM.dd HH:mm 답변", { locale: ko })}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-muted/30 rounded-xl text-center">
                      <Clock className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        답변을 준비 중입니다.
                      </p>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        답변이 등록되면 자동으로 업데이트됩니다.
                      </p>
                    </div>
                  )}
                </div>

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setSelectedInquiry(null)}
                >
                  닫기
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyInquiries;
