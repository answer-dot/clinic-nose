import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPhoneNumber } from "@/utils/phoneFormatter";
import { 
  ArrowLeft, 
  MapPin, 
  Plus, 
  Pencil, 
  Trash2, 
  Star, 
  Check,
  User,
  Phone,
  Home,
  Shield,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
} from "@/components/ui/alert-dialog";
import { useDeliveryAddress, type DeliveryAddress } from "@/hooks/useDeliveryAddress";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// Personal customs code validation (P + 12 digits)
const validateCustomsCode = (code: string): boolean => {
  if (!code) return true; // Optional field
  const pattern = /^P\d{12}$/;
  return pattern.test(code);
};

const DeliveryAddresses = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    addresses, 
    addAddress, 
    updateAddress, 
    deleteAddress, 
    setAsDefault 
  } = useDeliveryAddress(user?.id);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<DeliveryAddress | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    zipCode: "",
    address: "",
    detailAddress: "",
    customsCode: "",
    isDefault: false,
  });

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      zipCode: "",
      address: "",
      detailAddress: "",
      customsCode: "",
      isDefault: false,
    });
    setEditingAddress(null);
  };

  const handleOpenDialog = (address?: DeliveryAddress) => {
    if (address) {
      setEditingAddress(address);
      setFormData({
        name: address.name,
        phone: address.phone,
        zipCode: address.zipCode || "",
        address: address.address,
        detailAddress: address.detailAddress || "",
        customsCode: address.customsCode || "",
        isDefault: address.isDefault,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    resetForm();
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast.error("수령인 이름을 입력해주세요.");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("연락처를 입력해주세요.");
      return;
    }
    if (!formData.address.trim()) {
      toast.error("주소를 입력해주세요.");
      return;
    }
    if (formData.customsCode && !validateCustomsCode(formData.customsCode.trim())) {
      toast.error("통관고유부호 형식이 올바르지 않습니다. (예: P123456789012)");
      return;
    }

    const fullAddress = formData.detailAddress 
      ? `${formData.address} ${formData.detailAddress}`.trim()
      : formData.address;

    if (editingAddress) {
      updateAddress(editingAddress.id, {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        zipCode: formData.zipCode.trim(),
        address: fullAddress,
        detailAddress: formData.detailAddress.trim(),
        customsCode: formData.customsCode.trim() || undefined,
        isDefault: formData.isDefault,
      });
    } else {
      addAddress({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        zipCode: formData.zipCode.trim(),
        address: fullAddress,
        detailAddress: formData.detailAddress.trim(),
        customsCode: formData.customsCode.trim() || undefined,
        isDefault: formData.isDefault,
      });
    }

    handleCloseDialog();
  };

  const handleDelete = (id: string) => {
    deleteAddress(id);
    setDeleteConfirmId(null);
  };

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
          <h1 className="text-lg font-bold">배송지 관리</h1>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {/* Add Address Button */}
        <Button 
          className="w-full h-12 gap-2" 
          onClick={() => handleOpenDialog()}
          disabled={addresses.length >= 5}
        >
          <Plus className="w-5 h-5" />
          새 배송지 추가
        </Button>

        {addresses.length >= 5 && (
          <p className="text-xs text-muted-foreground text-center">
            배송지는 최대 5개까지 등록 가능합니다.
          </p>
        )}

        {/* Address List */}
        {addresses.length === 0 ? (
          <div className="py-16 text-center">
            <MapPin className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground mb-2">등록된 배송지가 없습니다</p>
            <p className="text-sm text-muted-foreground/70">
              자주 쓰는 배송지를 등록해보세요
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((address) => (
              <div
                key={address.id}
                className={`bg-card rounded-xl border p-4 ${
                  address.isDefault 
                    ? "border-primary ring-1 ring-primary/20" 
                    : "border-border"
                }`}
              >
                {/* Default Badge */}
                {address.isDefault && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <Star className="w-4 h-4 text-primary fill-primary" />
                    <span className="text-xs font-medium text-primary">기본 배송지</span>
                  </div>
                )}

                {/* Address Info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{address.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{address.phone}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Home className="w-4 h-4 text-muted-foreground mt-0.5" />
                    <div>
                      {address.zipCode && (
                        <span className="text-xs text-muted-foreground block">
                          [{address.zipCode}]
                        </span>
                      )}
                      <span className="text-sm text-muted-foreground">{address.address}</span>
                    </div>
                  </div>
                  {/* Customs Code Display */}
                  {address.customsCode && (
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-mono text-muted-foreground">
                        {address.customsCode}
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
                  {!address.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-9 text-xs gap-1.5"
                      onClick={() => setAsDefault(address.id)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      기본 배송지 설정
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-3"
                    onClick={() => handleOpenDialog(address)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-3 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteConfirmId(address.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? "배송지 수정" : "새 배송지 추가"}
            </DialogTitle>
            <DialogDescription>
              배송받을 주소 정보를 입력해주세요.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name" className="text-sm">
                수령인 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="홍길동"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="phone" className="text-sm">
                연락처 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="010-0000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: formatPhoneNumber(e.target.value) })}
                className="mt-1.5"
                maxLength={13}
              />
            </div>

            <div>
              <Label htmlFor="zipCode" className="text-sm">
                우편번호
              </Label>
              <Input
                id="zipCode"
                placeholder="12345"
                value={formData.zipCode}
                onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                className="mt-1.5"
                maxLength={5}
              />
            </div>

            <div>
              <Label htmlFor="address" className="text-sm">
                주소 <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="address"
                placeholder="시/도, 구/군, 동/면 주소"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="mt-1.5 resize-none"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="detailAddress" className="text-sm">
                상세주소
              </Label>
              <Input
                id="detailAddress"
                placeholder="아파트, 동/호수"
                value={formData.detailAddress}
                onChange={(e) => setFormData({ ...formData, detailAddress: e.target.value })}
                className="mt-1.5"
              />
            </div>

            {/* Customs Code Field */}
            <div className="pt-2 border-t border-border">
              <Label htmlFor="customsCode" className="text-sm flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                개인통관고유부호
              </Label>
              <Input
                id="customsCode"
                placeholder="P123456789012"
                value={formData.customsCode}
                onChange={(e) => setFormData({ ...formData, customsCode: e.target.value.toUpperCase() })}
                className="mt-1.5 font-mono"
                maxLength={13}
              />
              <div className="flex items-center gap-2 mt-2">
                <a
                  href="https://unipass.customs.go.kr/csp/persIndex.do"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  통관부호 발급/조회
                </a>
                <span className="text-xs text-muted-foreground">
                  (관세청)
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                한 번 등록하면 주문 시 자동으로 불러옵니다.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isDefault"
                checked={formData.isDefault}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, isDefault: checked === true })
                }
              />
              <Label htmlFor="isDefault" className="text-sm cursor-pointer">
                기본 배송지로 설정
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              취소
            </Button>
            <Button onClick={handleSubmit}>
              {editingAddress ? "수정" : "추가"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={!!deleteConfirmId} 
        onOpenChange={() => setDeleteConfirmId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>배송지 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 배송지를 삭제하시겠습니까? 삭제된 배송지는 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DeliveryAddresses;
