import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImagePlus, Trash2, GripVertical, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  useAllBanners,
  useCreateBanner,
  useUpdateBanner,
  useDeleteBanner,
  uploadBannerImage,
  type Banner,
} from "@/hooks/useBanners";
import { ImageUploadGuide } from "@/components/admin/ImageUploadGuide";

const AdminBanners = () => {
  const { data: banners, isLoading } = useAllBanners();
  const createBanner = useCreateBanner();
  const updateBanner = useUpdateBanner();
  const deleteBanner = useDeleteBanner();

  const [isUploading, setIsUploading] = useState(false);
  const [newBannerFile, setNewBannerFile] = useState<File | null>(null);
  const [newBannerPreview, setNewBannerPreview] = useState<string>("");
  const [newBannerLink, setNewBannerLink] = useState("");
  const [newBannerTitle, setNewBannerTitle] = useState("");
  const [newBannerDescription, setNewBannerDescription] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("이미지 파일만 업로드 가능합니다.");
        return;
      }
      setNewBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBanner = async () => {
    if (!newBannerFile) {
      toast.error("이미지를 선택해주세요.");
      return;
    }

    setIsUploading(true);
    try {
      const imageUrl = await uploadBannerImage(newBannerFile);

      await createBanner.mutateAsync({
        image_url: imageUrl,
        link_url: newBannerLink || null,
        title: newBannerTitle || null,
        description: newBannerDescription || null,
        is_active: true,
        display_order: (banners?.length || 0) + 1,
      });

      toast.success("배너가 업데이트되었습니다.");
      
      setNewBannerFile(null);
      setNewBannerPreview("");
      setNewBannerTitle("");
      setNewBannerDescription("");
      setNewBannerLink("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error: any) {
      console.error("Banner upload error:", error);
      toast.error("배너 업로드 실패: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleToggleActive = async (banner: Banner) => {
    try {
      await updateBanner.mutateAsync({
        id: banner.id,
        is_active: !banner.is_active,
      });
      toast.success(banner.is_active ? "배너가 비활성화되었습니다." : "배너가 활성화되었습니다.");
    } catch (error: any) {
      toast.error("변경 실패: " + error.message);
    }
  };

  const handleDeleteBanner = async (id: string) => {
    if (!confirm("정말 이 배너를 삭제하시겠습니까?")) return;
    
    try {
      await deleteBanner.mutateAsync(id);
      toast.success("배너가 삭제되었습니다.");
    } catch (error: any) {
      toast.error("삭제 실패: " + error.message);
    }
  };

  const clearNewBanner = () => {
    setNewBannerFile(null);
    setNewBannerPreview("");
    setNewBannerLink("");
    setNewBannerTitle("");
    setNewBannerDescription("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="h-40 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 md:space-y-8">
      <div className="space-y-3">
        <h1 className="text-xl md:text-2xl font-bold">배너 관리</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          메인 페이지 히어로 배너를 관리합니다.
        </p>
      </div>

      <Card>
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-base md:text-lg">새 배너 추가</CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
          <div>
            <Label className="text-sm font-medium">배너 이미지</Label>
            <ImageUploadGuide variant="banner" className="mt-1.5 mb-3" />
            
            {newBannerPreview ? (
              <div className="relative w-full aspect-square max-w-[300px] rounded-xl overflow-hidden border border-border">
                <img
                  src={newBannerPreview}
                  alt="미리보기"
                  className="w-full h-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 w-8 h-8"
                  onClick={clearNewBanner}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full max-w-[300px] aspect-square border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 border-muted-foreground/25 hover:bg-muted/50">
                <ImagePlus className="w-10 h-10 mb-3 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground mb-1">
                  배너 이미지를 선택하세요
                </span>
                <span className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP (최대 10MB)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div>
            <Label htmlFor="banner_title">배너 큰 제목 (선택)</Label>
            <Input
              id="banner_title"
              value={newBannerTitle}
              onChange={(e) => setNewBannerTitle(e.target.value)}
              placeholder="예: 여름 시즌 한정 세일"
              className="mt-1 max-w-md"
            />
          </div>

          <div>
            <Label htmlFor="banner_description">배너 작은 설명 (선택)</Label>
            <Input
              id="banner_description"
              value={newBannerDescription}
              onChange={(e) => setNewBannerDescription(e.target.value)}
              placeholder="예: 지금 바로 50% 할인 혜택을 만나보세요"
              className="mt-1 max-w-md"
            />
          </div>

          <div>
            <Label htmlFor="link_url">링크 URL (선택)</Label>
            <Input
              id="link_url"
              value={newBannerLink}
              onChange={(e) => setNewBannerLink(e.target.value)}
              placeholder="https://example.com/promotion"
              className="mt-1 max-w-md"
            />
          </div>

          <Button
            onClick={handleSaveBanner}
            disabled={!newBannerFile || isUploading}
            className="w-full max-w-md"
          >
            {isUploading ? "업로드 중..." : "배너 저장"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-base md:text-lg">등록된 배너 ({banners?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {banners && banners.length > 0 ? (
            <div className="space-y-2 md:space-y-3">
              {banners.map((banner, index) => (
                <div
                  key={banner.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 p-3 md:p-4 rounded-lg border ${
                    banner.is_active ? "bg-background" : "bg-muted/50 opacity-60"
                  }`}
                >
                  <div className="hidden sm:block">
                    <GripVertical className="w-5 h-5 text-muted-foreground cursor-grab" />
                  </div>
                  
                  <div className="w-full sm:w-14 h-40 sm:h-14 rounded overflow-hidden flex-shrink-0">
                    <img
                      src={banner.image_url}
                      alt={`배너 ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {banner.title || `배너 #${index + 1}`}
                    </p>
                    {banner.description && (
                      <p className="text-xs text-muted-foreground truncate">
                        {banner.description}
                      </p>
                    )}
                    {banner.link_url && (
                      <a
                        href={banner.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary flex items-center gap-1 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span className="truncate">{banner.link_url.slice(0, 30)}...</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={banner.is_active}
                        onCheckedChange={() => handleToggleActive(banner)}
                      />
                      <span className="text-xs text-muted-foreground">
                        {banner.is_active ? "활성" : "비활성"}
                      </span>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive h-8 w-8"
                      onClick={() => handleDeleteBanner(banner.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              등록된 배너가 없습니다.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminBanners;
