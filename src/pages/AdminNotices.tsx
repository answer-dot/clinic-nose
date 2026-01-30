import { useState } from "react";
import { Plus, Pencil, Trash2, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import {
  useNotices,
  useCreateNotice,
  useUpdateNotice,
  useDeleteNotice,
  Notice,
} from "@/hooks/useNotices";

const AdminNotices = () => {
  const { toast } = useToast();
  const { data: notices, isLoading } = useNotices();
  const createNotice = useCreateNotice();
  const updateNotice = useUpdateNotice();
  const deleteNotice = useDeleteNotice();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    is_active: true,
    is_important: false,
  });

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      is_active: true,
      is_important: false,
    });
    setEditingNotice(null);
  };

  const handleOpenDialog = (notice?: Notice) => {
    if (notice) {
      setEditingNotice(notice);
      setFormData({
        title: notice.title,
        content: notice.content,
        is_active: notice.is_active ?? true,
        is_important: notice.is_important ?? false,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingNotice) {
        await updateNotice.mutateAsync({ 
          id: editingNotice.id, 
          title: formData.title,
          content: formData.content,
          is_active: formData.is_active,
          is_important: formData.is_important,
        });
        toast({ title: "공지사항이 수정되었습니다" });
      } else {
        await createNotice.mutateAsync({
          title: formData.title,
          content: formData.content,
          is_active: formData.is_active,
          is_important: formData.is_important,
        });
        toast({ title: "공지사항이 등록되었습니다" });
      }
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast({ title: "오류가 발생했습니다", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotice.mutateAsync(id);
      toast({ title: "공지사항이 삭제되었습니다" });
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast({ title: "삭제 중 오류가 발생했습니다", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 md:gap-6">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold">공지사항 관리</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            쇼핑몰에 표시되는 공지사항을 관리합니다
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()} className="gap-2 h-9 md:h-10 text-sm shrink-0">
              <Plus className="w-4 h-4" />
              공지 등록
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-lg mx-auto rounded-xl shadow-xl">
            <DialogHeader className="space-y-2">
              <DialogTitle>
                {editingNotice ? "공지사항 수정" : "공지사항 등록"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 py-2">
              <div className="space-y-2">
                <Label htmlFor="title">제목</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="공지사항 제목"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">내용</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  placeholder="공지사항 내용을 입력하세요"
                  rows={6}
                  required
                />
              </div>
              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <Switch
                    id="is_important"
                    checked={formData.is_important}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_important: checked })
                    }
                  />
                  <Label htmlFor="is_important">상단 고정</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_active: checked })
                    }
                  />
                  <Label htmlFor="is_active">활성화</Label>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-4 border-t">
                {editingNotice ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive hover:border-destructive/50 gap-1.5"
                    onClick={() => {
                      if (confirm("정말로 삭제하시겠습니까?")) {
                        handleDelete(editingNotice.id);
                      }
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    삭제
                  </Button>
                ) : (
                  <div />
                )}
                <Button type="submit" className="px-8">
                  {editingNotice ? "수정하기" : "등록하기"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
      ) : notices && notices.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="text-xs font-medium">제목</TableHead>
                  <TableHead className="w-24 text-center text-xs font-medium">상태</TableHead>
                  <TableHead className="w-32 text-xs font-medium">등록일</TableHead>
                  <TableHead className="w-20 text-center text-xs font-medium">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notices.map((notice) => (
                  <TableRow key={notice.id} className="hover:bg-muted/20">
                    <TableCell className="py-3">
                      {notice.is_important && (
                        <Pin className="w-4 h-4 text-primary" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-sm py-3">{notice.title}</TableCell>
                    <TableCell className="text-center py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          notice.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {notice.is_active ? "활성" : "비활성"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground py-3">
                      {format(new Date(notice.created_at), "yyyy.MM.dd", {
                        locale: ko,
                      })}
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8"
                          onClick={() => handleOpenDialog(notice)}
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

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-border/50">
            {notices.map((notice) => (
              <div key={notice.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      {notice.is_important && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-medium">
                          <Pin className="w-3 h-3" /> 고정
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] ${
                          notice.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {notice.is_active ? "활성" : "비활성"}
                      </span>
                    </div>
                    <p className="font-medium text-sm">{notice.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(notice.created_at), "yyyy.MM.dd", { locale: ko })}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8 shrink-0"
                    onClick={() => handleOpenDialog(notice)}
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
          <div className="w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 rounded-full bg-muted/50 flex items-center justify-center">
            <Plus className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground" />
          </div>
          <p className="text-base md:text-lg font-medium text-muted-foreground">등록된 공지사항이 없습니다</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
            첫 번째 공지사항을 등록해보세요
          </p>
          <Button onClick={() => handleOpenDialog()} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            공지 등록하기
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminNotices;
