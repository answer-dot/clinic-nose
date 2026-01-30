import { useNavigate } from "react-router-dom";
import { ArrowLeft, Heart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const Wishlist = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="min-h-full bg-background">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
          <div className="px-4 py-3 flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">찜한 상품</h1>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <Heart className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">로그인이 필요합니다</p>
          <Button onClick={() => navigate("/auth")}>로그인하기</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">찜한 상품</h1>
        </div>
      </header>
      <main className="p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Heart className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">찜한 상품이 없습니다</p>
          <p className="text-sm text-muted-foreground mb-4">마음에 드는 상품을 찜해보세요!</p>
          <Button onClick={() => navigate("/")}>상품 둘러보기</Button>
        </div>
      </main>
    </div>
  );
};

export default Wishlist;
