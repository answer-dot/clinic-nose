import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CreditCard, Plus, Trash2, Star, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePaymentMethods } from "@/hooks/usePaymentMethods";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";

const PaymentMethods = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    paymentMethods,
    isLoading,
    addPaymentMethod,
    updatePaymentMethod,
    deletePaymentMethod,
  } = usePaymentMethods();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    card_name: "",
    card_last_four: "",
    card_brand: "",
    is_default: false,
  });

  const cardBrands = ["Visa", "Mastercard", "American Express", "신한", "삼성", "현대", "KB국민", "롯데", "하나"];

  const handleSubmit = async () => {
    if (!formData.card_name.trim()) return;
    if (!formData.card_last_four.trim() || formData.card_last_four.length !== 4) return;

    await addPaymentMethod.mutateAsync({
      card_name: formData.card_name,
      card_last_four: formData.card_last_four,
      card_brand: formData.card_brand || undefined,
      is_default: formData.is_default,
    });

    setFormData({ card_name: "", card_last_four: "", card_brand: "", is_default: false });
    setIsDialogOpen(false);
  };

  const handleSetDefault = async (id: string) => {
    await updatePaymentMethod.mutateAsync({
      id,
      updates: { is_default: true },
    });
  };

  const handleDelete = async (id: string) => {
    await deletePaymentMethod.mutateAsync(id);
  };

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
            <h1 className="text-lg font-bold">결제 수단 관리</h1>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <CreditCard className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">로그인이 필요합니다</p>
          <p className="text-sm text-muted-foreground mb-4">
            결제 수단을 관리하려면 로그인해주세요.
          </p>
          <Button onClick={() => navigate("/auth")}>로그인하기</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">결제 수단 관리</h1>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="w-4 h-4" />
                추가
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[90%] rounded-xl">
              <DialogHeader>
                <DialogTitle>결제 수단 등록</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="card_name" className="text-sm">
                    카드 별명 <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="card_name"
                    placeholder="예: 내 신용카드"
                    value={formData.card_name}
                    onChange={(e) =>
                      setFormData({ ...formData, card_name: e.target.value })
                    }
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="card_last_four" className="text-sm">
                    카드 뒷 4자리 <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="card_last_four"
                    placeholder="0000"
                    maxLength={4}
                    value={formData.card_last_four}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        card_last_four: e.target.value.replace(/\D/g, ""),
                      })
                    }
                    className="mt-1.5 font-mono"
                  />
                </div>
                <div>
                  <Label className="text-sm">카드사 (선택)</Label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {cardBrands.map((brand) => (
                      <button
                        key={brand}
                        type="button"
                        className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                          formData.card_brand === brand
                            ? "bg-foreground text-background border-foreground"
                            : "bg-background text-foreground border-border hover:border-foreground/50"
                        }`}
                        onClick={() =>
                          setFormData({
                            ...formData,
                            card_brand: formData.card_brand === brand ? "" : brand,
                          })
                        }
                      >
                        {brand}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="is_default"
                    checked={formData.is_default}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_default: checked === true })
                    }
                  />
                  <Label htmlFor="is_default" className="text-sm cursor-pointer">
                    기본 결제 수단으로 설정
                  </Label>
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={
                    !formData.card_name.trim() ||
                    formData.card_last_four.length !== 4 ||
                    addPaymentMethod.isPending
                  }
                  className="w-full"
                >
                  {addPaymentMethod.isPending ? "등록 중..." : "등록하기"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="p-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : paymentMethods.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CreditCard className="w-16 h-16 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              등록된 결제 수단이 없습니다
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              자주 사용하는 카드를 등록해두면 편리하게 결제할 수 있습니다.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border"
              >
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm truncate">
                      {method.card_name}
                    </span>
                    {method.is_default && (
                      <span className="px-1.5 py-0.5 text-[10px] bg-primary text-primary-foreground rounded">
                        기본
                      </span>
                    )}
                    {method.is_last_used && !method.is_default && (
                      <span className="px-1.5 py-0.5 text-[10px] bg-muted text-muted-foreground rounded">
                        최근
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {method.card_brand && `${method.card_brand} · `}
                    **** {method.card_last_four}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!method.is_default && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleSetDefault(method.id)}
                      disabled={updatePaymentMethod.isPending}
                    >
                      <Star className="w-4 h-4" />
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="max-w-[90%] rounded-xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle>결제 수단 삭제</AlertDialogTitle>
                        <AlertDialogDescription>
                          "{method.card_name}" 카드를 삭제하시겠습니까?
                          이 작업은 되돌릴 수 없습니다.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>취소</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(method.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          삭제
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info text */}
        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            💡 등록된 결제 수단은 결제 시 빠르게 선택할 수 있으며, 
            실제 결제 정보는 안전하게 암호화되어 관리됩니다.
          </p>
        </div>
      </main>
    </div>
  );
};

export default PaymentMethods;
