import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  useFaqs,
  useCreateFaq,
  useUpdateFaq,
  useDeleteFaq,
  FAQ,
} from "@/hooks/useFaqs";

// FAQ 카테고리 정의 (사용자 페이지와 동일)
const FAQ_CATEGORIES = [
  { value: "shipping", label: "배송/통관" },
  { value: "order", label: "주문/결제" },
  { value: "adult", label: "주류/성인인증" },
  { value: "cancel", label: "취소/반품" },
  { value: "member", label: "회원/기타" },
] as const;

// 카테고리 코드를 라벨로 변환
const getCategoryLabel = (category: string | null) => {
  const found = FAQ_CATEGORIES.find((c) => c.value === category);
  return found ? found.label : "기타";
};

// 카테고리별 배지 색상
const getCategoryColor = (category: string | null) => {
  switch (category) {
    case "shipping":
      return "bg-blue-100 text-blue-700";
    case "order":
      return "bg-green-100 text-green-700";
    case "adult":
      return "bg-purple-100 text-purple-700";
    case "cancel":
      return "bg-orange-100 text-orange-700";
    case "member":
      return "bg-gray-100 text-gray-700";
    default:
      return "bg-muted text-muted-foreground";
  }
};

const AdminFaqs = () => {
  const { toast } = useToast();
  const { data: faqs, isLoading } = useFaqs();
  const createFaq = useCreateFaq();
  const updateFaq = useUpdateFaq();
  const deleteFaq = useDeleteFaq();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [formData, setFormData] = useState({
    question: "",
    answer: "",
    category: "shipping",
    display_order: 0,
    is_active: true,
  });

  const resetForm = () => {
    setFormData({
      question: "",
      answer: "",
      category: "shipping",
      display_order: 0,
      is_active: true,
    });
    setEditingFaq(null);
  };

  const handleOpenDialog = (faq?: FAQ) => {
    if (faq) {
      setEditingFaq(faq);
      setFormData({
        question: faq.question,
        answer: faq.answer,
        category: faq.category || "shipping",
        display_order: faq.display_order || 0,
        is_active: faq.is_active,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingFaq) {
        await updateFaq.mutateAsync({ id: editingFaq.id, ...formData });
        toast({ title: "FAQ가 수정되었습니다" });
      } else {
        await createFaq.mutateAsync(formData);
        toast({ title: "FAQ가 등록되었습니다" });
      }
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast({ title: "오류가 발생했습니다", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFaq.mutateAsync(id);
      toast({ title: "FAQ가 삭제되었습니다" });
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
          <h1 className="text-xl md:text-2xl font-bold">FAQ 관리</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            자주 묻는 질문을 관리하고 카테고리별로 정리합니다
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()} className="gap-2 h-9 md:h-10 text-sm shrink-0">
              <Plus className="w-4 h-4" />
              FAQ 등록
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-lg mx-auto rounded-xl shadow-xl">
            <DialogHeader className="space-y-2">
              <DialogTitle>
                {editingFaq ? "FAQ 수정" : "FAQ 등록"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 py-2">
              <div className="space-y-2">
                <Label htmlFor="category">카테고리</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="카테고리 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {FAQ_CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="question">질문</Label>
                <Input
                  id="question"
                  value={formData.question}
                  onChange={(e) =>
                    setFormData({ ...formData, question: e.target.value })
                  }
                  placeholder="자주 묻는 질문을 입력하세요"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="answer">답변</Label>
                <Textarea
                  id="answer"
                  value={formData.answer}
                  onChange={(e) =>
                    setFormData({ ...formData, answer: e.target.value })
                  }
                  placeholder="답변 내용을 입력하세요"
                  rows={6}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="display_order">정렬 순서</Label>
                  <Input
                    id="display_order"
                    type="number"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        display_order: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="flex items-end gap-2 pb-2">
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
                {editingFaq ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive hover:border-destructive/50 gap-1.5"
                    onClick={() => {
                      if (confirm("정말로 삭제하시겠습니까?")) {
                        handleDelete(editingFaq.id);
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
                  {editingFaq ? "수정하기" : "등록하기"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
      ) : faqs && faqs.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-16 text-xs font-medium">순서</TableHead>
                  <TableHead className="w-28 text-xs font-medium">카테고리</TableHead>
                  <TableHead className="text-xs font-medium">질문</TableHead>
                  <TableHead className="w-24 text-center text-xs font-medium">상태</TableHead>
                  <TableHead className="w-20 text-center text-xs font-medium">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {faqs.map((faq) => (
                  <TableRow key={faq.id} className="hover:bg-muted/20">
                    <TableCell className="text-center text-muted-foreground text-sm py-3">
                      {faq.display_order}
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="secondary"
                        className={`text-xs ${getCategoryColor(faq.category)}`}
                      >
                        {getCategoryLabel(faq.category)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium text-sm py-3 max-w-[300px] truncate">
                      {faq.question}
                    </TableCell>
                    <TableCell className="text-center py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          faq.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {faq.is_active ? "활성" : "비활성"}
                      </span>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8"
                          onClick={() => handleOpenDialog(faq)}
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
            {faqs.map((faq) => (
              <div key={faq.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${getCategoryColor(faq.category)}`}
                      >
                        {getCategoryLabel(faq.category)}
                      </Badge>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] ${
                          faq.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {faq.is_active ? "활성" : "비활성"}
                      </span>
                    </div>
                    <p className="font-medium text-sm leading-relaxed">{faq.question}</p>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                      {faq.answer}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8 shrink-0"
                    onClick={() => handleOpenDialog(faq)}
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
          <p className="text-base md:text-lg font-medium text-muted-foreground">등록된 FAQ가 없습니다</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
            첫 번째 FAQ를 등록해보세요
          </p>
          <Button onClick={() => handleOpenDialog()} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            FAQ 등록하기
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminFaqs;
