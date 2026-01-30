import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Check, Image as ImageIcon, Loader2 } from "lucide-react";
import { koreanToSlug } from "@/utils/koreanToSlug";

interface StorageImage {
  name: string;
  url: string;
  created_at: string;
  guessedName: string;
  guessedPrice: number;
  selected: boolean;
}

// 파일명에서 상품명/가격 추측
const guessProductInfo = (filename: string): { name: string; price: number } => {
  const lowerName = filename.toLowerCase();
  
  // 파일명 패턴 매칭
  if (lowerName.includes('suntory') || lowerName.includes('산토리')) {
    return { name: '산토리 천연수 550ml', price: 1200 };
  }
  if (lowerName.includes('ichiran') || lowerName.includes('이치란')) {
    return { name: '이치란 라멘 봉지면 (5식입)', price: 15000 };
  }
  if (lowerName.includes('asahi') || lowerName.includes('아사히')) {
    return { name: '아사히 슈퍼드라이 500ml', price: 3500 };
  }
  if (lowerName.includes('kirin') || lowerName.includes('기린')) {
    return { name: '기린 이치방 500ml', price: 3200 };
  }
  if (lowerName.includes('kakubin') || lowerName.includes('가쿠빈')) {
    return { name: '산토리 가쿠빈 위스키 700ml', price: 28000 };
  }
  if (lowerName.includes('pocky') || lowerName.includes('포키')) {
    return { name: '글리코 포키 초코', price: 2500 };
  }
  if (lowerName.includes('calbee') || lowerName.includes('칼비')) {
    return { name: '칼비 감자칩 우스시오', price: 3000 };
  }
  if (lowerName.includes('shiseido') || lowerName.includes('시세이도')) {
    return { name: '시세이도 퍼펙트 UV 프로텍터', price: 32000 };
  }
  if (lowerName.includes('sk-ii') || lowerName.includes('sk2')) {
    return { name: 'SK-II 피테라 에센스 75ml', price: 189000 };
  }
  if (lowerName.includes('uniqlo') || lowerName.includes('유니클로')) {
    return { name: '유니클로 에어리즘 티셔츠', price: 19900 };
  }
  if (lowerName.includes('muji') || lowerName.includes('무인양품')) {
    return { name: '무인양품 오가닉 코튼 티셔츠', price: 25000 };
  }
  
  // 기본값 - 파일명 일부 사용
  const baseName = filename.split('/').pop()?.split('.')[0] || '미확인 상품';
  return { name: `복구 상품 (${baseName.slice(0, 10)})`, price: 10000 };
};

export default function AdminImageRecovery() {
  const navigate = useNavigate();
  const [images, setImages] = useState<StorageImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const SUPABASE_URL = "https://ehgqiheqojpuwzkpaley.supabase.co";

  useEffect(() => {
    fetchStorageImages();
  }, []);

  const fetchStorageImages = async () => {
    try {
      const { data, error } = await supabase.storage
        .from('products')
        .list('', { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });

      if (error) throw error;

      // 리뷰 이미지 제외, 상품 이미지만 필터링
      const productImages = (data || []).filter(
        (file) => !file.name.startsWith('reviews/') && file.name.match(/\.(jpg|jpeg|png|webp|gif)$/i)
      );

      const imagesWithUrls: StorageImage[] = productImages.map((file) => {
        const guess = guessProductInfo(file.name);
        return {
          name: file.name,
          url: `${SUPABASE_URL}/storage/v1/object/public/products/${file.name}`,
          created_at: file.created_at || '',
          guessedName: guess.name,
          guessedPrice: guess.price,
          selected: true,
        };
      });

      setImages(imagesWithUrls);
    } catch (err) {
      console.error('Storage 조회 실패:', err);
      toast.error('이미지 목록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, selected: !img.selected } : img))
    );
  };

  const updateGuessedName = (index: number, name: string) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, guessedName: name } : img))
    );
  };

  const updateGuessedPrice = (index: number, price: number) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, guessedPrice: price } : img))
    );
  };

  const registerSelectedProducts = async () => {
    const selected = images.filter((img) => img.selected);
    if (selected.length === 0) {
      toast.error('등록할 이미지를 선택해주세요');
      return;
    }

    setRegistering(true);

    try {
      const productsToInsert = selected.map((img, idx) => ({
        name: img.guessedName,
        slug: koreanToSlug(img.guessedName) + '-' + Date.now() + idx,
        price: img.guessedPrice,
        image_url: img.url,
        images: [img.url],
        is_active: true,
        is_new: true,
        description: '복구된 상품입니다. 상세 정보를 업데이트해주세요.',
        stock: 100,
      }));

      const { data, error } = await supabase
        .from('products')
        .insert(productsToInsert)
        .select();

      if (error) throw error;

      toast.success(`${data?.length || 0}개 상품이 임시 등록되었습니다!`);
      navigate('/admin/products');
    } catch (err) {
      console.error('상품 등록 실패:', err);
      toast.error('상품 등록 중 오류가 발생했습니다');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/products')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-2xl font-bold">Storage 이미지 복구</h1>
      </div>

      <Card className="mb-6 border-orange-300 bg-orange-50">
        <CardHeader>
          <CardTitle className="text-orange-700 text-lg">⚠️ 복구 안내</CardTitle>
        </CardHeader>
        <CardContent className="text-orange-600 text-sm space-y-1">
          <p>• 파일명을 기반으로 상품명/가격을 추측했습니다.</p>
          <p>• 선택한 이미지만 임시 상품으로 등록됩니다.</p>
          <p>• 등록 후 [상품 관리]에서 상세 정보를 수정하세요.</p>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center mb-4">
        <p className="text-muted-foreground">
          총 <strong>{images.length}</strong>개 이미지 / 선택됨:{' '}
          <strong>{images.filter((i) => i.selected).length}</strong>개
        </p>
        <Button onClick={registerSelectedProducts} disabled={registering}>
          {registering ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              등록 중...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              선택 상품 등록
            </>
          )}
        </Button>
      </div>

      {images.length === 0 ? (
        <Card className="p-12 text-center">
          <ImageIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Storage에 상품 이미지가 없습니다.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((img, idx) => (
            <Card
              key={img.name}
              className={`overflow-hidden cursor-pointer transition-all ${
                img.selected ? 'ring-2 ring-primary' : 'opacity-60'
              }`}
              onClick={() => toggleSelection(idx)}
            >
              <div className="aspect-square relative bg-gray-100">
                <img
                  src={img.url}
                  alt={img.guessedName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/placeholder.svg';
                  }}
                />
                {img.selected && (
                  <div className="absolute top-2 right-2 bg-primary text-white rounded-full p-1">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </div>
              <CardContent className="p-3 space-y-2" onClick={(e) => e.stopPropagation()}>
                <Input
                  value={img.guessedName}
                  onChange={(e) => updateGuessedName(idx, e.target.value)}
                  placeholder="상품명"
                  className="text-sm"
                />
                <Input
                  type="number"
                  value={img.guessedPrice}
                  onChange={(e) => updateGuessedPrice(idx, parseInt(e.target.value) || 0)}
                  placeholder="가격"
                  className="text-sm"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
