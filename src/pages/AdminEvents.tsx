import { useState } from "react";
import { useEvents, useCreateEvent, useUpdateEvent, useDeleteEvent, type Event } from "@/hooks/useEvents";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, ImageIcon, Gift, X, Search, Package } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader, MultiImageUploader } from "@/components/ImageUploader";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImageUploadGuide } from "@/components/admin/ImageUploadGuide";

interface EventFormData {
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
  banner_image_url: string;
  link_url: string;
  detail_images: string[];
  is_active: boolean;
  product_ids: string[];
}

const AdminEvents = () => {
  const { data: events, isLoading } = useEvents();
  const { data: products } = useProducts();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [activeTab, setActiveTab] = useState("basic");
  const [formData, setFormData] = useState<EventFormData>({
    title: "",
    subtitle: "",
    description: "",
    image_url: "",
    banner_image_url: "",
    link_url: "",
    detail_images: [],
    is_active: true,
    product_ids: [],
  });

  const resetForm = () => {
    setFormData({
      title: "",
      subtitle: "",
      description: "",
      image_url: "",
      banner_image_url: "",
      link_url: "",
      detail_images: [],
      is_active: true,
      product_ids: [],
    });
    setEditingId(null);
    setProductSearch("");
    setActiveTab("basic");
  };

  const handleOpenCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (event: Event) => {
    setEditingId(event.id);
    const eventProductIds = (event as any).product_ids || [];
    setFormData({
      title: event.title,
      subtitle: event.subtitle || "",
      description: event.description || "",
      image_url: event.image_url || "",
      banner_image_url: (event as any).banner_image_url || "",
      link_url: (event as any).link_url || "",
      detail_images: (event as any).detail_images || [],
      is_active: event.is_active,
      product_ids: Array.isArray(eventProductIds) ? eventProductIds : [],
    });
    setProductSearch("");
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast.error("제목을 입력해주세요.");
      return;
    }

    try {
      const eventData = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim() || null,
        description: formData.description.trim() || null,
        image_url: formData.image_url.trim() || null,
        banner_image_url: formData.banner_image_url.trim() || null,
        link_url: formData.link_url.trim() || null,
        detail_images: formData.detail_images,
        is_active: formData.is_active,
        event_type: "event",
        product_ids: formData.product_ids,
      };

      if (editingId) {
        await updateEvent.mutateAsync({ id: editingId, ...eventData });
        toast.success("수정되었습니다.");
      } else {
        await createEvent.mutateAsync(eventData);
        toast.success("등록되었습니다.");
      }
      setDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;
    if (!confirm("정말로 삭제하시겠습니까?")) return;

    try {
      await deleteEvent.mutateAsync(editingId);
      toast.success("삭제되었습니다.");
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
          <h1 className="text-xl md:text-2xl font-bold">기획전</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            프로모션 기획전을 관리합니다
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="gap-2 h-9 md:h-10 text-sm shrink-0">
          <Plus className="w-4 h-4 md:w-5 md:h-5" />
          새 기획전 등록
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 md:py-20">
          <div className="w-8 h-8 md:w-10 md:h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4" />
          <p className="text-sm text-muted-foreground">불러오는 중...</p>
        </div>
      ) : events && events.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-[80px] text-xs font-medium">이미지</TableHead>
                  <TableHead className="text-xs font-medium">제목</TableHead>
                  <TableHead className="text-xs font-medium">연결 상품</TableHead>
                  <TableHead className="text-center text-xs font-medium">노출</TableHead>
                  <TableHead className="w-[80px] text-center text-xs font-medium">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => {
                  const eventProductIds = (event as any).product_ids || [];
                  const productCount = Array.isArray(eventProductIds) ? eventProductIds.length : 0;
                  
                  return (
                    <TableRow key={event.id} className="hover:bg-muted/20">
                      <TableCell className="py-3">
                        <div className="w-16 h-10 bg-muted rounded-lg overflow-hidden">
                          {event.image_url ? (
                            <img
                              src={event.image_url}
                              alt={event.title}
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
                          <p className="font-medium text-sm">{event.title}</p>
                          {event.subtitle && (
                            <p className="text-xs text-muted-foreground mt-0.5">{event.subtitle}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge variant="secondary" className="text-xs">
                          <Package className="w-3 h-3 mr-1" />
                          {productCount}개 상품
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                            event.is_active
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          {event.is_active ? "노출중" : "숨김"}
                        </span>
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="flex justify-center">
                          <Button
                            variant="outline"
                            size="icon"
                            className="w-8 h-8"
                            onClick={() => handleOpenEdit(event)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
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
            {events.map((event) => {
              const eventProductIds = (event as any).product_ids || [];
              const productCount = Array.isArray(eventProductIds) ? eventProductIds.length : 0;
              
              return (
                <div key={event.id} className="p-4 space-y-3">
                  <div className="flex gap-3">
                    <div className="w-20 h-14 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                      {event.image_url ? (
                        <img
                          src={event.image_url}
                          alt={event.title}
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
                        <Badge variant="secondary" className="text-[10px] px-1.5">
                          {productCount}개 상품
                        </Badge>
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            event.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {event.is_active ? "노출중" : "숨김"}
                        </span>
                      </div>
                      <p className="font-medium text-sm truncate">{event.title}</p>
                      {event.subtitle && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{event.subtitle}</p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      className="w-8 h-8 shrink-0"
                      onClick={() => handleOpenEdit(event)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
          <Gift className="w-12 h-12 md:w-16 md:h-16 text-muted-foreground mx-auto mb-3 md:mb-4" />
          <p className="text-base md:text-lg font-medium text-muted-foreground">등록된 기획전이 없습니다</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4 md:mb-6">
            첫 번째 기획전을 등록해보세요
          </p>
          <Button onClick={handleOpenCreate} className="gap-2 h-9 md:h-10 text-sm">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            기획전 등록하기
          </Button>
        </div>
      )}

      {/* Event Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) {
          resetForm();
        }
      }}>
        <DialogContent className="w-[90vw] max-w-[500px] mx-auto rounded-xl shadow-xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="space-y-2 p-4 sm:p-6 pb-0 sm:pb-0 flex-shrink-0">
            <DialogTitle>{editingId ? "기획전 수정" : "새 기획전 등록"}</DialogTitle>
            <DialogDescription>
              기획전 정보를 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0 overflow-hidden px-4 sm:px-6">
              <TabsList className="grid w-full grid-cols-2 mb-4 flex-shrink-0">
                <TabsTrigger value="basic">기본 정보</TabsTrigger>
                <TabsTrigger value="detail">상세페이지</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-5 flex-1 overflow-y-auto overflow-x-hidden pr-1 pb-2" style={{ maxHeight: 'calc(85vh - 220px)' }}>
                <div className="space-y-2">
                  <Label htmlFor="title">제목 *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="예: 닷사이 23 특가 기획전"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subtitle">부제목</Label>
                  <Input
                    id="subtitle"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    placeholder="예: 최대 50% 할인"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">설명</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="상세 설명을 입력하세요"
                    rows={3}
                  />
                </div>


                <div className="space-y-2">
                  <ImageUploadGuide variant="banner" className="mb-2" />
                  <ImageUploader
                    bucket="events"
                    value={formData.image_url}
                    onChange={(url) => setFormData({ ...formData, image_url: url })}
                    label="대표 이미지 (권장: 800px 가로)"
                    folder="banners"
                  />
                </div>


                <div className="space-y-2">
                  <Label htmlFor="link_url">연결할 URL</Label>
                  <Input
                    id="link_url"
                    value={formData.link_url}
                    onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                    placeholder="예: /product/123 또는 https://..."
                  />
                  <p className="text-xs text-muted-foreground">
                    클릭 시 이동할 페이지 (비워두면 상세페이지로 이동)
                  </p>
                </div>

                {/* 상품 연결 섹션 */}
                <div className="space-y-3 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-semibold text-purple-700 dark:text-purple-400 flex items-center gap-2">
                        <Package className="w-4 h-4" />
                        연결 상품 ({formData.product_ids.length}개)
                      </Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        기획전에 포함할 상품을 선택하세요
                      </p>
                    </div>
                  </div>

                  {/* 선택된 상품 목록 */}
                  {formData.product_ids.length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-2">
                      {formData.product_ids.map((productId) => {
                        const product = products?.find(p => p.id === productId);
                        if (!product) return null;
                        return (
                          <Badge
                            key={productId}
                            variant="secondary"
                            className="flex items-center gap-1.5 pr-1"
                          >
                            <span className="max-w-[150px] truncate">{product.name}</span>
                            <button
                              type="button"
                              onClick={() => setFormData({
                                ...formData,
                                product_ids: formData.product_ids.filter(id => id !== productId)
                              })}
                              className="ml-1 p-0.5 hover:bg-muted rounded"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        );
                      })}
                    </div>
                  )}

                  {/* 상품 검색 */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="상품명으로 검색..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="pl-9 bg-white dark:bg-background"
                    />
                  </div>

                  {/* 상품 목록 */}
                  <ScrollArea className="h-[200px] rounded-md border bg-white dark:bg-background">
                    <div className="p-2 space-y-1">
                      {products
                        ?.filter(product => 
                          product.is_active && 
                          product.name.toLowerCase().includes(productSearch.toLowerCase())
                        )
                        .map((product) => {
                          const isSelected = formData.product_ids.includes(product.id);
                          return (
                            <div
                              key={product.id}
                              className={`flex items-center gap-3 p-2 rounded-md cursor-pointer transition-colors ${
                                isSelected ? 'bg-purple-100 dark:bg-purple-900/30' : 'hover:bg-muted'
                              }`}
                              onClick={() => {
                                if (isSelected) {
                                  setFormData({
                                    ...formData,
                                    product_ids: formData.product_ids.filter(id => id !== product.id)
                                  });
                                } else {
                                  setFormData({
                                    ...formData,
                                    product_ids: [...formData.product_ids, product.id]
                                  });
                                }
                              }}
                            >
                              <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                                isSelected 
                                  ? 'bg-primary border-primary text-primary-foreground' 
                                  : 'border-muted-foreground'
                              }`}>
                                {isSelected && <span className="text-xs">✓</span>}
                              </div>
                              <div className="w-10 h-10 bg-muted rounded overflow-hidden flex-shrink-0">
                                {product.image_url ? (
                                  <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Package className="w-4 h-4 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{product.name}</p>
                              </div>
                            </div>
                          );
                        })}
                      {products?.filter(product => 
                        product.is_active && 
                        product.name.toLowerCase().includes(productSearch.toLowerCase())
                      ).length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          검색 결과가 없습니다
                        </p>
                      )}
                    </div>
                  </ScrollArea>
                </div>




                <div className="flex items-center justify-between py-2">
                  <div>
                    <Label>노출 여부</Label>
                    <p className="text-xs text-muted-foreground">메인 페이지에 표시</p>
                  </div>
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                </div>
              </TabsContent>

              <TabsContent value="detail" className="space-y-5 flex-1 overflow-y-auto overflow-x-hidden pr-1 pb-2" style={{ maxHeight: 'calc(85vh - 220px)' }}>
                <div className="p-4 bg-muted/50 rounded-lg border border-dashed border-border">
                  <h4 className="font-medium text-sm mb-2">상세페이지 에디터</h4>
                  <p className="text-xs text-muted-foreground mb-3 break-words">
                    이미지를 순서대로 업로드하면 상세페이지가 자동으로 구성됩니다.
                  </p>
                  <ImageUploadGuide variant="detail" className="mb-4" />
                  <MultiImageUploader
                    bucket="events"
                    value={formData.detail_images}
                    onChange={(urls) => setFormData({ ...formData, detail_images: urls })}
                    label="상세 이미지"
                    folder="details"
                    maxImages={15}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex items-center justify-between p-4 sm:p-6 pt-4 border-t flex-shrink-0 bg-background">
              {editingId ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="gap-1.5"
                  onClick={handleDelete}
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
                <Button type="submit" disabled={createEvent.isPending || updateEvent.isPending}>
                  {createEvent.isPending || updateEvent.isPending ? "처리 중..." : editingId ? "수정" : "등록"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEvents;