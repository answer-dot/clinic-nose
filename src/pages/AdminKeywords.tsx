import { useState } from "react";
import { useAllKeywords, useCreateKeyword, useUpdateKeyword, useDeleteKeyword } from "@/hooks/useKeywords";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Search, Flame, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface KeywordFormData {
  keyword: string;
  name: string;
  sort_order: number;
  is_hot: boolean;
  is_new: boolean;
}

const AdminKeywords = () => {
  const { data: keywords, isLoading } = useAllKeywords();
  const createKeyword = useCreateKeyword();
  const updateKeyword = useUpdateKeyword();
  const deleteKeyword = useDeleteKeyword();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<KeywordFormData>({
    keyword: "",
    name: "",
    sort_order: 1,
    is_hot: false,
    is_new: false,
  });

  const resetForm = () => {
    // 다음 순위 자동 계산
    const nextOrder = keywords?.length ? Math.max(...keywords.map(k => k.sort_order || 0)) + 1 : 1;
    setFormData({
      keyword: "",
      name: "",
      sort_order: Math.min(nextOrder, 10),
      is_hot: false,
      is_new: false,
    });
    setEditingId(null);
  };

  const handleOpenCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (keyword: any) => {
    setEditingId(keyword.id);
    setFormData({
      keyword: keyword.keyword,
      name: keyword.name || keyword.keyword,
      sort_order: keyword.sort_order || 1,
      is_hot: keyword.is_hot ?? false,
      is_new: keyword.is_new ?? false,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error("키워드를 입력해주세요");
      return;
    }

    if (formData.sort_order < 1 || formData.sort_order > 10) {
      toast.error("순위는 1~10 사이로 입력해주세요");
      return;
    }
    
    try {
      if (editingId) {
        await updateKeyword.mutateAsync({
          id: editingId,
          keyword: formData.name.toLowerCase().trim(),
          name: formData.name.trim(),
          sort_order: formData.sort_order,
          is_hot: formData.is_hot,
          is_new: formData.is_new,
        });
        toast.success("키워드가 수정되었습니다");
      } else {
        await createKeyword.mutateAsync({
          keyword: formData.name.toLowerCase().trim(),
          name: formData.name.trim(),
          sort_order: formData.sort_order,
          is_hot: formData.is_hot,
          is_new: formData.is_new,
        });
        toast.success("키워드가 추가되었습니다");
      }
      setDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("정말로 삭제하시겠습니까?")) return;
    try {
      await deleteKeyword.mutateAsync(id);
      toast.success("키워드가 삭제되었습니다");
      setDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 md:gap-6">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold">인기 검색어 관리</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            1~10위까지 키워드를 등록하면 검색창에 자동 반영됩니다
          </p>
        </div>
        <Button 
          onClick={handleOpenCreate} 
          className="gap-2 h-9 md:h-10 text-sm shrink-0"
          disabled={(keywords?.length || 0) >= 10}
        >
          <Plus className="w-4 h-4 md:w-5 md:h-5" />
          키워드 추가
        </Button>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          💡 순위(1~10)를 지정하면 검색창의 인기검색어 섹션에 해당 순서대로 표시됩니다.
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 md:py-20">
          <div className="w-8 h-8 md:w-10 md:h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4" />
          <p className="text-sm text-muted-foreground">키워드 불러오는 중...</p>
        </div>
      ) : keywords && keywords.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-[80px] text-center text-xs font-medium">순위</TableHead>
                  <TableHead className="text-xs font-medium">키워드</TableHead>
                  <TableHead className="text-center text-xs font-medium">상태</TableHead>
                  <TableHead className="w-[100px] text-center text-xs font-medium">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keywords.map((keyword) => (
                  <TableRow key={keyword.id} className="hover:bg-muted/20">
                    <TableCell className="text-center py-3">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold">
                        {keyword.sort_order}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-sm py-3">{keyword.name}</TableCell>
                    <TableCell className="text-center py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {keyword.is_hot && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded text-xs font-medium">
                            <Flame className="w-3 h-3" /> HOT
                          </span>
                        )}
                        {keyword.is_new && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded text-xs font-medium">
                            <Sparkles className="w-3 h-3" /> NEW
                          </span>
                        )}
                        {!keyword.is_hot && !keyword.is_new && "-"}
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex justify-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8"
                          onClick={() => handleOpenEdit(keyword)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-8 h-8 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(keyword.id)}
                        >
                          <Trash2 className="w-4 h-4" />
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
            {keywords.map((keyword) => (
              <div key={keyword.id} className="p-4 flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold shrink-0">
                  {keyword.sort_order}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{keyword.name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    {keyword.is_hot && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded text-[10px] font-medium">
                        <Flame className="w-2.5 h-2.5" /> HOT
                      </span>
                    )}
                    {keyword.is_new && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded text-[10px] font-medium">
                        <Sparkles className="w-2.5 h-2.5" /> NEW
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8"
                    onClick={() => handleOpenEdit(keyword)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8 text-destructive hover:text-destructive"
                    onClick={() => handleDelete(keyword.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
          <Search className="w-12 h-12 md:w-16 md:h-16 text-muted-foreground mx-auto mb-3 md:mb-4" />
          <p className="text-base md:text-lg font-medium text-muted-foreground">등록된 키워드가 없습니다</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
            인기 검색어를 추가해보세요 (최대 10개)
          </p>
          <Button onClick={handleOpenCreate} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            키워드 추가하기
          </Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-md mx-auto rounded-xl shadow-xl">
          <DialogHeader className="space-y-2">
            <DialogTitle>{editingId ? "키워드 수정" : "키워드 추가"}</DialogTitle>
            <DialogDescription>
              인기 검색어를 추가하거나 수정합니다.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">키워드 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="예: 신상품, 인기상품, 할인"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="sort_order">순위 (1~10) *</Label>
              <Input
                id="sort_order"
                type="number"
                min="1"
                max="10"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 1 })}
                placeholder="1"
                required
              />
              <p className="text-xs text-muted-foreground">숫자가 작을수록 상위에 표시됩니다</p>
            </div>
            
            <div className="flex items-center justify-between py-1">
              <div>
                <Label>HOT 표시</Label>
                <p className="text-xs text-muted-foreground">🔥 아이콘 표시</p>
              </div>
              <Switch
                checked={formData.is_hot}
                onCheckedChange={(checked) => setFormData({ ...formData, is_hot: checked })}
              />
            </div>
            
            <div className="flex items-center justify-between py-1">
              <div>
                <Label>NEW 표시</Label>
                <p className="text-xs text-muted-foreground">✨ 아이콘 표시</p>
              </div>
              <Switch
                checked={formData.is_new}
                onCheckedChange={(checked) => setFormData({ ...formData, is_new: checked })}
              />
            </div>
            
            <div className="flex items-center justify-between pt-4 border-t">
              {editingId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive hover:border-destructive/50 gap-1.5"
                  onClick={() => handleDelete(editingId)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  삭제
                </Button>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={createKeyword.isPending || updateKeyword.isPending}>
                  {createKeyword.isPending || updateKeyword.isPending ? "처리 중..." : editingId ? "수정" : "추가"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminKeywords;
