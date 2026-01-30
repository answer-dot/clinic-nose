import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Eye,
  Mail,
  Phone,
  MessageCircle,
  Search,
  Bell
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  useInquiries, 
  useUpdateInquiry, 
  useDeleteInquiry,
  type Inquiry 
} from "@/hooks/useInquiries";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STATUS_CONFIG = {
  pending: { label: "대기중", color: "bg-red-500 text-white border-red-500", icon: Clock },
  in_progress: { label: "처리중", color: "bg-orange-500 text-white border-orange-500", icon: MessageSquare },
  resolved: { label: "완료", color: "bg-blue-500 text-white border-blue-500", icon: CheckCircle2 },
  closed: { label: "종료", color: "bg-gray-400 text-white border-gray-400", icon: XCircle },
};

const REPLY_METHOD_CONFIG = {
  email: { label: "이메일", icon: Mail },
  kakao: { label: "카카오톡", icon: MessageCircle },
  phone: { label: "전화", icon: Phone },
};

const AdminInquiries = () => {
  const { data: inquiries, isLoading } = useInquiries();
  const updateInquiry = useUpdateInquiry();
  const deleteInquiry = useDeleteInquiry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [adminNotes, setAdminNotes] = useState("");
  const [showNewAlert, setShowNewAlert] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Real-time subscription for inquiries with proper status logging
  useEffect(() => {
    console.log('[Real-time] Setting up Supabase Realtime subscription for inquiries...');
    
    const channel = supabase
      .channel('admin-inquiries-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'inquiries',
        },
        (payload) => {
          console.log('[Real-time] ✅ New inquiry received:', payload);
          // Refetch data
          queryClient.invalidateQueries({ queryKey: ["inquiries"] });
          
          // Show notification
          setShowNewAlert(true);
          toast({
            title: "🔔 새 문의가 접수되었습니다!",
            description: (payload.new as Inquiry)?.subject || "문의 내용을 확인해주세요.",
          });

          // Play notification sound
          try {
            if (audioRef.current) {
              audioRef.current.play().catch(() => {
                // Audio play failed (user interaction required)
              });
            }
          } catch (e) {
            console.log("[Real-time] Audio notification failed:", e);
          }

          // Auto-hide alert after 5 seconds
          setTimeout(() => setShowNewAlert(false), 5000);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'inquiries',
        },
        (payload) => {
          console.log('[Real-time] ✅ Inquiry updated:', payload);
          // Refetch data
          queryClient.invalidateQueries({ queryKey: ["inquiries"] });
          
          // If the updated inquiry is currently selected, update it
          if (selectedInquiry && (payload.new as Inquiry).id === selectedInquiry.id) {
            setSelectedInquiry(payload.new as Inquiry);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'inquiries',
        },
        (payload) => {
          console.log('[Real-time] ✅ Inquiry deleted:', payload);
          queryClient.invalidateQueries({ queryKey: ["inquiries"] });
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('[Real-time] ✅ Successfully subscribed to inquiries table!');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[Real-time] ❌ Channel error:', err);
        } else if (status === 'TIMED_OUT') {
          console.error('[Real-time] ❌ Subscription timed out');
        } else if (status === 'CLOSED') {
          console.log('[Real-time] Channel closed');
        } else {
          console.log('[Real-time] Subscription status:', status);
        }
      });

    return () => {
      console.log('[Real-time] Cleaning up subscription...');
      supabase.removeChannel(channel);
    };
  }, [queryClient, toast, selectedInquiry]);

  const handleOpenDetail = (inquiry: Inquiry) => {
    setSelectedInquiry(inquiry);
    setAdminNotes(inquiry.admin_notes || "");
    
    // Mark as read
    if (!inquiry.is_read) {
      updateInquiry.mutate({ id: inquiry.id, data: { is_read: true } });
    }
  };

  const handleStatusChange = (status: string) => {
    if (!selectedInquiry) return;
    
    const data: { status: string; replied_at?: string } = { status };
    if (status === "resolved" && !selectedInquiry.replied_at) {
      data.replied_at = new Date().toISOString();
    }
    
    updateInquiry.mutate(
      { id: selectedInquiry.id, data },
      {
        onSuccess: () => {
          // Update local state immediately
          setSelectedInquiry({ 
            ...selectedInquiry, 
            status: status as Inquiry["status"],
            replied_at: data.replied_at || selectedInquiry.replied_at
          });
          toast({
            title: "✅ 상태가 변경되었습니다!",
            description: `상태: ${STATUS_CONFIG[status as keyof typeof STATUS_CONFIG]?.label || status}`,
          });
        }
      }
    );
  };

  // 답변 저장 + 자동으로 '답변 완료' 상태 변경 + 팝업 닫기
  const handleSaveAndComplete = () => {
    if (!selectedInquiry) return;
    
    const updateData: { admin_notes: string; status: string; replied_at?: string } = {
      admin_notes: adminNotes,
      status: "resolved",
    };
    
    // 답변 시간 기록
    if (!selectedInquiry.replied_at) {
      updateData.replied_at = new Date().toISOString();
    }
    
    updateInquiry.mutate(
      { id: selectedInquiry.id, data: updateData },
      {
        onSuccess: () => {
          toast({
            title: "✅ 답변이 저장되었습니다!",
            description: "상태가 '완료'로 자동 변경되었습니다.",
          });
          // 팝업 닫기
          setSelectedInquiry(null);
          setAdminNotes("");
        }
      }
    );
  };

  // 메모만 저장 (상태 변경 없이)
  const handleSaveNotesOnly = () => {
    if (!selectedInquiry) return;
    updateInquiry.mutate(
      { id: selectedInquiry.id, data: { admin_notes: adminNotes } },
      {
        onSuccess: () => {
          toast({
            title: "✅ 메모가 저장되었습니다!",
          });
        }
      }
    );
  };

  const handleDelete = (id: string) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteInquiry.mutate(id);
      setSelectedInquiry(null);
    }
  };

  const filteredInquiries = inquiries?.filter(inquiry => {
    const matchesSearch = 
      inquiry.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inquiry.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inquiry.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || inquiry.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const unreadCount = inquiries?.filter(i => !i.is_read).length || 0;

  return (
    <div className="space-y-6">
      {/* Hidden audio element for notification sound */}
      <audio 
        ref={audioRef} 
        src="data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU" 
        preload="auto"
      />

      {/* New inquiry alert banner */}
      {showNewAlert && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-primary text-primary-foreground px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
            <Bell className="w-5 h-5 animate-bounce" />
            <span className="font-medium">새 문의가 접수되었습니다!</span>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => setShowNewAlert(false)}
            >
              닫기
            </Button>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          1:1 문의 관리
          {unreadCount > 0 && (
            <Badge variant="destructive" className="text-xs">
              {unreadCount} 건 미확인
            </Badge>
          )}
          <span className="ml-2 text-xs font-normal text-green-600 flex items-center gap-1">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            실시간 연결됨
          </span>
        </h1>
        <p className="text-muted-foreground">고객 문의를 확인하고 답변을 관리합니다.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="이름, 이메일, 제목으로 검색"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="상태 필터" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="pending">대기중</SelectItem>
            <SelectItem value="in_progress">처리중</SelectItem>
            <SelectItem value="resolved">완료</SelectItem>
            <SelectItem value="closed">종료</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : filteredInquiries && filteredInquiries.length > 0 ? (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">상태</TableHead>
                <TableHead>제목</TableHead>
                <TableHead className="hidden sm:table-cell">이름</TableHead>
                <TableHead className="hidden md:table-cell">이메일</TableHead>
                <TableHead className="w-[140px]">접수일</TableHead>
                <TableHead className="w-[80px]">확인</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInquiries.map((inquiry) => {
                const StatusIcon = STATUS_CONFIG[inquiry.status].icon;
                return (
                  <TableRow
                    key={inquiry.id}
                    className={`cursor-pointer hover:bg-muted/50 ${!inquiry.is_read ? "bg-primary/5" : ""}`}
                    onClick={() => handleOpenDetail(inquiry)}
                  >
                    <TableCell>
                      <Badge variant="outline" className={STATUS_CONFIG[inquiry.status].color}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {STATUS_CONFIG[inquiry.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {!inquiry.is_read && (
                        <span className="inline-block w-2 h-2 rounded-full bg-primary mr-2" />
                      )}
                      {inquiry.subject}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{inquiry.name}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {inquiry.email}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(inquiry.created_at), "MM.dd HH:mm", { locale: ko })}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          접수된 문의가 없습니다.
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedInquiry && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  문의 상세
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Info */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">이름</p>
                    <p className="font-medium">{selectedInquiry.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">이메일</p>
                    <p className="font-medium">{selectedInquiry.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">연락처</p>
                    <p className="font-medium">{selectedInquiry.phone || "-"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">접수일</p>
                    <p className="font-medium">
                      {format(new Date(selectedInquiry.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">희망 답변 방식</p>
                    <p className="font-medium flex items-center gap-1">
                      {selectedInquiry.reply_method && REPLY_METHOD_CONFIG[selectedInquiry.reply_method] ? (
                        <>
                          {(() => {
                            const Icon = REPLY_METHOD_CONFIG[selectedInquiry.reply_method].icon;
                            return <Icon className="w-4 h-4" />;
                          })()}
                          {REPLY_METHOD_CONFIG[selectedInquiry.reply_method].label}
                        </>
                      ) : (
                        "이메일"
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">상태</p>
                    <Badge variant="outline" className={`mt-1 ${STATUS_CONFIG[selectedInquiry.status].color}`}>
                      {(() => {
                        const StatusIcon = STATUS_CONFIG[selectedInquiry.status].icon;
                        return <StatusIcon className="w-3 h-3 mr-1" />;
                      })()}
                      {STATUS_CONFIG[selectedInquiry.status].label}
                    </Badge>
                  </div>
                </div>

                {/* Subject & Message */}
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">제목</p>
                  <p className="font-semibold text-lg">{selectedInquiry.subject}</p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">문의 내용</p>
                  <div className="p-4 bg-card border rounded-lg whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </div>
                </div>

                {/* Admin Notes */}
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground font-medium">관리자 메모 / 답변 내용</p>
                  <Textarea
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="답변 내용 또는 내부 메모를 작성하세요"
                    rows={4}
                    className="resize-none"
                  />
                  <div className="flex gap-2">
                    <Button onClick={handleSaveNotesOnly} variant="outline" size="sm">
                      메모만 저장
                    </Button>
                    <Button 
                      onClick={handleSaveAndComplete} 
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      저장 + 답변완료
                    </Button>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-between pt-4 border-t">
                  <Button
                    variant="destructive"
                    onClick={() => handleDelete(selectedInquiry.id)}
                  >
                    삭제
                  </Button>
                  <Button variant="outline" onClick={() => setSelectedInquiry(null)}>
                    닫기
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminInquiries;