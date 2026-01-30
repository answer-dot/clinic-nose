import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { formatPhoneNumber } from "@/utils/phoneFormatter";
import { ArrowLeft, CreditCard, Check, MapPin, User, Phone, MessageSquare, Shield, ExternalLink, AlertTriangle, Fingerprint, ChevronDown, Ticket, ChevronRight, Truck, Info, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { useCreateOrder } from "@/hooks/useOrders";
import { useDeliveryAddress } from "@/hooks/useDeliveryAddress";
import { useShippingSettings, calculateShippingFee, getRemainingForFreeShipping } from "@/hooks/useShippingSettings";

import { useAvailableCoupons, useUseCoupon, UserCoupon } from "@/hooks/useCoupons";
import { useAuth } from "@/contexts/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AdultBadge from "@/components/AdultBadge";
import BankAccountInfo from "@/components/BankAccountInfo";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { useCreateGroupBuyParticipation } from "@/hooks/useGroupBuyParticipants";

interface CartItem {
  id: string | number;
  name: string;
  price: number;
  image: string;
  quantity: number;
  isAdult?: boolean;
}

interface SingleProductState {
  product: {
    id: string;
    name: string;
    brand?: string | null;
    image_url?: string | null;
    sale_price: number;
    is_adult?: boolean;
  };
  quantity: number;
  options?: {
    size?: string;
    color?: string;
  };
}

interface CartCheckoutState {
  fromCart: true;
  cartItems: CartItem[];
  totalPrice: number;
}

type CheckoutState = SingleProductState | CartCheckoutState;

const defaultPaymentOptions = [
  { id: "bank", name: "무통장 입금", available: true },
  { id: "kakao", name: "카카오페이", available: false },
  { id: "toss", name: "토스", available: false },
  { id: "card", name: "신용카드", available: false },
];

// Personal customs code validation (P + 12 digits)
const validateCustomsCode = (code: string): boolean => {
  const pattern = /^P\d{12}$/;
  return pattern.test(code);
};

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const createOrder = useCreateOrder();
  const { addresses, getDefaultAddress, saveFromCheckout } = useDeliveryAddress(user?.id);
  const { data: availableCoupons = [] } = useAvailableCoupons();
  const useCouponMutation = useUseCoupon();
  const { data: shippingSettings } = useShippingSettings();
  const createGroupBuyParticipation = useCreateGroupBuyParticipation();

  const state = location.state as CheckoutState | null;

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    deliveryMessage: "",
    customsCode: "",
    // 환불 계좌 정보 (무통장 입금용)
    refundBankName: "",
    refundAccountNumber: "",
    refundAccountHolder: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("bank");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<UserCoupon | null>(null);
  const [showCouponPicker, setShowCouponPicker] = useState(false);
  const [isJejuOrIsland, setIsJejuOrIsland] = useState(false);

  // Load default address on mount
  useEffect(() => {
    const defaultAddr = getDefaultAddress();
    if (defaultAddr) {
      setFormData((prev) => ({
        ...prev,
        name: defaultAddr.name,
        phone: defaultAddr.phone,
        address: defaultAddr.address,
        customsCode: defaultAddr.customsCode || prev.customsCode,
      }));
    }
  }, [getDefaultAddress]);

  // 장바구니에서 온 경우와 단일 상품 구매를 구분
  const isFromCart = state && "fromCart" in state && state.fromCart;
  
  // 장바구니 아이템들 또는 단일 상품 정보
  const cartItems = isFromCart ? (state as CartCheckoutState).cartItems : [];
  const singleProduct = !isFromCart && state ? (state as SingleProductState) : null;
  
  // 성인 상품 여부 확인
  const hasAdultItems = isFromCart 
    ? cartItems.some(item => item.isAdult) 
    : singleProduct?.product?.is_adult || false;
  
  // 공동구매 상품 여부 확인 (결제 UI 분기용)
  const isGroupBuy = !isFromCart && singleProduct?.product && 
    (singleProduct.product as any).isGroupBuy;
  
  // 총 금액 계산
  const basePrice = isFromCart 
    ? (state as CartCheckoutState).totalPrice 
    : singleProduct 
      ? singleProduct.product.sale_price * singleProduct.quantity 
      : 0;
  
  // 배송비 계산
  const defaultShipping = {
    base_shipping_fee: 10000,
    free_shipping_threshold: 150000,
    jeju_additional_fee: 5000,
    shipping_enabled: true,
  };
  const currentShippingSettings = shippingSettings || defaultShipping;
  const shippingFee = calculateShippingFee(basePrice, currentShippingSettings, isJejuOrIsland);
  const remainingForFreeShipping = getRemainingForFreeShipping(basePrice, currentShippingSettings);
  
  // 쿠폰 할인 적용
  const couponDiscount = selectedCoupon ? selectedCoupon.discount_amount : 0;
  const totalPrice = Math.max(0, basePrice - couponDiscount + shippingFee);

  // 총 수량 계산
  const totalQuantity = isFromCart
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : singleProduct?.quantity || 0;

  // 상품명 (주문 시 표시용)
  const getProductName = () => {
    if (isFromCart && cartItems.length > 0) {
      return cartItems.length > 1 
        ? `${cartItems[0].name} 외 ${cartItems.length - 1}건`
        : cartItems[0].name;
    }
    if (singleProduct) {
      return singleProduct.product.name + 
        (singleProduct.options?.size ? ` (${singleProduct.options.size})` : "") + 
        (singleProduct.options?.color ? ` - ${singleProduct.options.color}` : "");
    }
    return "";
  };

  // 대표 이미지
  const getMainImage = () => {
    if (isFromCart && cartItems.length > 0) {
      return cartItems[0].image;
    }
    return singleProduct?.product.image_url || null;
  };

  // Check session storage for existing identity verification
  // 중요: 본인인증(identity_verified)은 결제 성공과 별개입니다
  // 결제 완료 ≠ 성인인증 자동 완료
  useEffect(() => {
    const identityVerified = sessionStorage.getItem("adult_identity_verified") === "true" ||
                              sessionStorage.getItem("identity_verified") === "true";
    if (identityVerified) {
      setIdentityVerified(true);
    }
  }, []);

  if (!state) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground mb-4">주문 정보가 없습니다.</p>
        <Button onClick={() => navigate("/")}>홈으로 돌아가기</Button>
      </div>
    );
  }

  /**
   * 본인인증 처리 (PASS/아이핀)
   * 
   * 중요: 이것은 실제 본인인증 시뮬레이션입니다.
   * 결제 성공과는 완전히 별개의 프로세스입니다.
   * - 결제 성공 ≠ 성인인증 자동 완료
   * - 본인인증을 통해야만 성인 상품 결제가 가능
   */
  const handleIdentityVerification = () => {
    // Simulate identity verification (PASS/I-PIN)
    toast.success("본인인증이 완료되었습니다.", {
      description: "PASS 인증으로 본인 확인이 완료되었습니다.",
    });
    setIdentityVerified(true);
    // Store with new key and legacy key for compatibility
    sessionStorage.setItem("adult_identity_verified", "true");
    sessionStorage.setItem("adult_identity_verified_at", new Date().toISOString());
    sessionStorage.setItem("identity_verified", "true");
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error("이름을 입력해주세요.");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("연락처를 입력해주세요.");
      return;
    }
    if (!formData.address.trim()) {
      toast.error("배송지를 입력해주세요.");
      return;
    }
    if (!formData.customsCode.trim()) {
      toast.error("개인통관고유부호를 입력해주세요.");
      return;
    }
    if (!validateCustomsCode(formData.customsCode.trim())) {
      toast.error("개인통관고유부호 형식이 올바르지 않습니다. (예: P123456789012)");
      return;
    }

    // Check identity verification for adult products
    if (hasAdultItems && !identityVerified) {
      toast.error("성인 상품 구매를 위해 본인인증이 필요합니다.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 장바구니 주문인 경우: 첫 번째 아이템 정보로 주문 생성 (또는 여러 주문 생성)
      const productName = getProductName();
      const mainImage = getMainImage();
      const unitPrice = isFromCart 
        ? Math.round(basePrice / totalQuantity) 
        : singleProduct!.product.sale_price;

      const order = await createOrder.mutateAsync({
        product_id: isFromCart ? undefined : singleProduct!.product.id,
        product_name: productName,
        product_image: mainImage || undefined,
        quantity: totalQuantity,
        unit_price: unitPrice,
        total_amount: totalPrice,
        shipping_fee: shippingFee,
        customer_name: formData.name,
        customer_phone: formData.phone,
        customer_address: formData.address,
        delivery_message: formData.deliveryMessage || "",
        customs_code: formData.customsCode.trim(),
        payment_method: paymentMethod,
        user_id: "", // Will be set in the hook
        status: "paid", // 테스트 결제: 바로 결제완료 처리
      });

      // 쿠폰 사용 처리
      if (selectedCoupon) {
        await useCouponMutation.mutateAsync(selectedCoupon.id);
      }

      // 공동구매 참여 기록 (공구 상품인 경우)
      // 상품 ID를 사용하여 참여 기록 (products 테이블 기반)
      const isGroupBuy = !isFromCart && singleProduct?.product && 
        (singleProduct.product as any).isGroupBuy;
      const groupBuyProductId = !isFromCart && singleProduct?.product && 
        (singleProduct.product as any).id;
      
      if (isGroupBuy && groupBuyProductId && order.id) {
        try {
          await createGroupBuyParticipation.mutateAsync({
            productId: groupBuyProductId,
            orderId: order.id,
            quantity: totalQuantity,
            refundBankName: formData.refundBankName || undefined,
            refundAccountNumber: formData.refundAccountNumber || undefined,
            refundAccountHolder: formData.refundAccountHolder || undefined,
          });
        } catch (err) {
          console.error("공동구매 참여 기록 실패:", err);
        }
      }

      // Auto-save address for first-time orders
      saveFromCheckout({
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        customsCode: formData.customsCode.trim() || undefined,
      });

      /**
       * ⚠️ 중요: 결제 완료 ≠ 성인인증 완료
       * 
       * 여기서 성인인증 상태(sessionStorage의 adult_*, identity_verified 등)를
       * 절대 변경하지 않습니다. 결제와 성인인증은 완전히 독립적인 프로세스입니다.
       * - 성인 상품 결제를 위한 본인인증은 이미 위에서 체크됨
       * - 결제 성공이 새로운 성인인증을 부여하지 않음
       */
      
      // 가상 결제 완료 팝업 표시
      toast.success("가상 결제가 완료되었습니다!", {
        description: `주문번호: ${order.order_number}`,
        duration: 3000,
      });

      // 잠시 후 주문 완료 페이지로 이동 (성인인증 상태 변경 없음)
      setTimeout(() => {
        navigate("/order-success", {
          state: {
            orderNumber: order.order_number,
            totalPrice,
            shippingFee,
            productPrice: basePrice - couponDiscount,
            productName,
            customerPhone: formData.phone,
          },
        });
      }, 500);
    } catch (error: any) {
      toast.error("주문 실패: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-full bg-background relative">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-muted rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-lg">주문/결제</h1>
        </div>
      </header>

      <div className="p-4 space-y-6 pb-40">
        {/* Adult Product Warning */}
        {hasAdultItems && (
          <section className="bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-800 p-4">
            <div className="flex items-start gap-3">
              <AdultBadge size="md" />
              <div>
                <h3 className="font-bold text-red-700 dark:text-red-400 text-sm">
                  성인 전용 상품 주문
                </h3>
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  본 상품은 청소년 유해매체물로서 만 19세 미만의 청소년은 구매할 수 없습니다.
                  결제 진행을 위해 본인인증이 필요합니다.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Identity Verification for Adult Products */}
        {hasAdultItems && (
          <section className="bg-card rounded-xl border border-border p-4 space-y-4">
            <h2 className="font-bold flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-primary" />
              본인 인증
            </h2>

            {!identityVerified ? (
              <>
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    성인 상품 구매를 위해 본인인증이 필요합니다.
                    인증 완료 후 결제가 가능합니다.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-14 flex flex-col items-center justify-center gap-1"
                    onClick={handleIdentityVerification}
                  >
                    <span className="text-lg">📱</span>
                    <span className="text-xs font-medium">PASS 인증</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-14 flex flex-col items-center justify-center gap-1"
                    onClick={handleIdentityVerification}
                  >
                    <span className="text-lg">🆔</span>
                    <span className="text-xs font-medium">아이핀 인증</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg">
                <Check className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400">
                    본인인증 완료
                  </p>
                  <p className="text-xs text-green-600 dark:text-green-500">
                    성인 확인이 완료되었습니다.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Delivery Info */}
        <section className="bg-card rounded-xl border border-border p-4 space-y-4">
          <h2 className="font-bold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            배송 정보
          </h2>

          {/* Saved Address Picker */}
          {addresses.length > 0 && (
            <div className="mb-4">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-between h-10 text-sm"
                onClick={() => setShowAddressPicker(!showAddressPicker)}
              >
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  저장된 배송지에서 선택
                </span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showAddressPicker ? "rotate-180" : ""}`} />
              </Button>
              
              {showAddressPicker && (
                <div className="mt-2 space-y-2 p-3 bg-muted/30 rounded-lg border border-border">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        formData.name === addr.name && formData.phone === addr.phone
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:bg-muted/50"
                      }`}
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          name: addr.name,
                          phone: addr.phone,
                          address: addr.address,
                          customsCode: addr.customsCode || prev.customsCode,
                        }));
                        setShowAddressPicker(false);
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{addr.name}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-primary text-primary-foreground rounded">
                            기본
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{addr.phone}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{addr.address}</p>
                      {addr.customsCode && (
                        <p className="text-xs text-muted-foreground font-mono mt-1">
                          통관: {addr.customsCode}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <Label htmlFor="name" className="text-sm flex items-center gap-1.5 mb-1.5">
                <User className="w-3.5 h-3.5" />
                수령인 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="이름을 입력하세요"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="phone" className="text-sm flex items-center gap-1.5 mb-1.5">
                <Phone className="w-3.5 h-3.5" />
                연락처 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="010-0000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: formatPhoneNumber(e.target.value) })}
                maxLength={13}
              />
            </div>

            <div>
              <Label htmlFor="address" className="text-sm flex items-center gap-1.5 mb-1.5">
                <MapPin className="w-3.5 h-3.5" />
                배송지 <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="address"
                placeholder="주소를 입력하세요"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="resize-none"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="message" className="text-sm flex items-center gap-1.5 mb-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                배송 메시지 (선택)
              </Label>
              <Input
                id="message"
                placeholder="부재 시 문 앞에 놓아주세요"
                value={formData.deliveryMessage}
                onChange={(e) => setFormData({ ...formData, deliveryMessage: e.target.value })}
              />
            </div>
          </div>
        </section>

        {/* Personal Customs Code - Required for overseas purchases */}
        <section className="bg-card rounded-xl border border-border p-4 space-y-4">
          <h2 className="font-bold flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            통관 정보
          </h2>

          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription className="text-xs">
              해외 직구 상품의 통관을 위해 개인통관고유부호가 반드시 필요합니다.
            </AlertDescription>
          </Alert>

          <div>
            <Label htmlFor="customsCode" className="text-sm flex items-center gap-1.5 mb-1.5">
              개인통관고유부호 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="customsCode"
              placeholder="P123456789012"
              value={formData.customsCode}
              onChange={(e) => setFormData({ ...formData, customsCode: e.target.value.toUpperCase() })}
              maxLength={13}
              className="font-mono"
            />
            <div className="flex items-center gap-2 mt-2">
              <a
                href="https://unipass.customs.go.kr/csp/persIndex.do"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                개인통관고유부호 발급/조회
              </a>
              <span className="text-xs text-muted-foreground">
                (관세청 유니패스)
              </span>
            </div>
          </div>
        </section>

        {/* Order Summary */}
        <section className="bg-card rounded-xl border border-border p-4">
          <h2 className="font-bold mb-4">주문 상품</h2>
          
          {/* 장바구니에서 온 경우 여러 상품 표시 */}
          {isFromCart ? (
            <div className="space-y-3">
              {cartItems.map((item, index) => (
                <div key={item.id} className={`flex gap-4 ${index > 0 ? "pt-3 border-t border-border" : ""}`}>
                  <div className="w-16 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0 relative">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    {item.isAdult && (
                      <div className="absolute top-0.5 left-0.5">
                        <AdultBadge size="sm" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-2">{item.name}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-muted-foreground">수량: {item.quantity}개</span>
                      <span className="font-bold text-sm text-primary">
                        {(item.price * item.quantity).toLocaleString()}원
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : singleProduct ? (
            <div className="flex gap-4">
              <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0 relative">
                {singleProduct.product.image_url ? (
                  <img
                    src={singleProduct.product.image_url}
                    alt={singleProduct.product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                {singleProduct.product.is_adult && (
                  <div className="absolute top-1 left-1">
                    <AdultBadge size="sm" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">{singleProduct.product.brand}</p>
                <p className="font-medium text-sm line-clamp-2">{singleProduct.product.name}</p>
                {singleProduct.options && (singleProduct.options.size || singleProduct.options.color) && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {singleProduct.options.size && `사이즈: ${singleProduct.options.size}`}
                    {singleProduct.options.size && singleProduct.options.color && " / "}
                    {singleProduct.options.color && `색상: ${singleProduct.options.color}`}
                  </p>
                )}
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm text-muted-foreground">수량: {singleProduct.quantity}개</span>
                  <span className="font-bold text-primary">
                    {basePrice.toLocaleString()}원
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Coupon Selection Section */}
        {user && (
          <section className="bg-card rounded-xl border border-border p-4 space-y-4">
            <h2 className="font-bold flex items-center gap-2">
              <Ticket className="w-4 h-4 text-primary" />
              쿠폰 적용
            </h2>

            {selectedCoupon ? (
              <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-primary">{selectedCoupon.coupon_name}</p>
                    <p className="text-lg font-bold text-primary">
                      -{selectedCoupon.discount_amount.toLocaleString()}원
                    </p>
                    {selectedCoupon.expires_at && (
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(selectedCoupon.expires_at), 'M월 d일', { locale: ko })}까지
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCoupon(null)}
                  >
                    취소
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full justify-between h-12"
                onClick={() => setShowCouponPicker(!showCouponPicker)}
              >
                <span className="flex items-center gap-2">
                  <Ticket className="w-4 h-4" />
                  {availableCoupons.length > 0 
                    ? `사용 가능한 쿠폰 ${availableCoupons.length}장`
                    : "사용 가능한 쿠폰 없음"
                  }
                </span>
                <ChevronRight className={`w-4 h-4 transition-transform ${showCouponPicker ? "rotate-90" : ""}`} />
              </Button>
            )}

            {showCouponPicker && !selectedCoupon && availableCoupons.length > 0 && (
              <div className="space-y-2 mt-2">
                {availableCoupons.map((coupon) => {
                  const isApplicable = basePrice >= coupon.discount_amount;
                  return (
                    <button
                      key={coupon.id}
                      type="button"
                      disabled={!isApplicable}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        isApplicable
                          ? "border-border bg-background hover:border-primary hover:bg-primary/5"
                          : "border-border bg-muted/50 opacity-60 cursor-not-allowed"
                      }`}
                      onClick={() => {
                        if (isApplicable) {
                          setSelectedCoupon(coupon);
                          setShowCouponPicker(false);
                          toast.success(`${coupon.coupon_name} 적용!`);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{coupon.coupon_name}</p>
                          <p className="text-lg font-bold text-primary">
                            {coupon.discount_amount.toLocaleString()}원 할인
                          </p>
                        </div>
                        {!isApplicable && (
                          <span className="text-xs text-muted-foreground">
                            최소 {coupon.discount_amount.toLocaleString()}원 이상
                          </span>
                        )}
                      </div>
                      {coupon.expires_at && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(coupon.expires_at), 'yyyy년 M월 d일', { locale: ko })}까지
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Payment Method */}
        <section className="bg-card rounded-xl border border-border p-4">
          <h2 className="font-bold mb-3 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            결제 수단
          </h2>

          {/* Test Period Notice */}
          <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              현재는 테스트 기간으로 무통장 입금만 가능합니다.
            </p>
          </div>

          <RadioGroup value={paymentMethod} onValueChange={(value) => {
            const selectedOption = defaultPaymentOptions.find(o => o.id === value);
            if (selectedOption && !selectedOption.available) {
              toast.error("현재 결제 시스템 점검 중입니다.", {
                description: "정식 오픈 후 이용 가능합니다.",
              });
              return;
            }
            setPaymentMethod(value);
          }}>
            <div className="space-y-2">
              {defaultPaymentOptions.map((method) => (
                <label
                  key={method.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                    !method.available 
                      ? "border-border bg-muted/50 cursor-not-allowed opacity-60"
                      : paymentMethod === method.id
                        ? "border-primary bg-primary/5 cursor-pointer"
                        : "border-border hover:border-primary/50 cursor-pointer"
                  }`}
                >
                  <RadioGroupItem 
                    value={method.id} 
                    id={method.id} 
                    disabled={!method.available}
                    className={!method.available ? "opacity-50" : ""}
                  />
                  <span className={`font-medium ${!method.available ? "text-muted-foreground" : ""}`}>
                    {method.name}
                  </span>
                  {!method.available && (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded font-medium">
                      준비 중
                    </span>
                  )}
                  {method.available && paymentMethod === method.id && (
                    <Check className="w-4 h-4 text-primary ml-auto" />
                  )}
                </label>
              ))}
            </div>
          </RadioGroup>

          {/* 무통장 입금 선택 시 계좌 정보 및 환불 계좌 입력 */}
          {paymentMethod === "bank" && (
            <div className="mt-4 space-y-4">
              <BankAccountInfo showTitle={true} showNotice={true} />
              
              {/* 환불 계좌 정보 입력 */}
              <div className="p-4 bg-muted/30 rounded-lg border border-border space-y-3">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-orange-500" />
                  환불 계좌 정보
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isGroupBuy 
                    ? "공구 미달성 또는 환불 발생 시 입금받으실 계좌를 입력해주세요."
                    : "무통장 입금 환불 발생 시 입금받으실 계좌를 입력해주세요."
                  }
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="refundBankName" className="text-xs text-muted-foreground">은행명</Label>
                    <Input
                      id="refundBankName"
                      placeholder="예: 국민은행"
                      value={formData.refundBankName}
                      onChange={(e) => setFormData({ ...formData, refundBankName: e.target.value })}
                      className="mt-1 h-10"
                    />
                  </div>
                  <div>
                    <Label htmlFor="refundAccountHolder" className="text-xs text-muted-foreground">예금주</Label>
                    <Input
                      id="refundAccountHolder"
                      placeholder="예: 홍길동"
                      value={formData.refundAccountHolder}
                      onChange={(e) => setFormData({ ...formData, refundAccountHolder: e.target.value })}
                      className="mt-1 h-10"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="refundAccountNumber" className="text-xs text-muted-foreground">계좌번호</Label>
                  <Input
                    id="refundAccountNumber"
                    placeholder="예: 123-456-789012"
                    value={formData.refundAccountNumber}
                    onChange={(e) => setFormData({ ...formData, refundAccountNumber: e.target.value })}
                    className="mt-1 h-10"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Price Summary */}
        <section className="bg-card rounded-xl border border-border p-4">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">상품 금액</span>
              <span>{basePrice.toLocaleString()}원</span>
            </div>
            {selectedCoupon && (
              <div className="flex justify-between text-primary">
                <span className="flex items-center gap-1">
                  <Ticket className="w-3 h-3" />
                  쿠폰 할인
                </span>
                <span>-{couponDiscount.toLocaleString()}원</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-1">
                <Truck className="w-3 h-3" />
                해외 배송비
              </span>
              {shippingFee === 0 ? (
                <span className="text-primary font-medium">무료</span>
              ) : (
                <span>{shippingFee.toLocaleString()}원</span>
              )}
            </div>
            {remainingForFreeShipping > 0 && shippingFee > 0 && (
              <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                <Info className="w-3 h-3 inline mr-1" />
                {remainingForFreeShipping.toLocaleString()}원 더 구매하시면 무료 배송!
              </div>
            )}
            <div className="border-t border-border pt-2 mt-2 flex justify-between">
              <span className="font-bold">총 결제 금액</span>
              <span className="text-xl font-bold text-primary">
                {totalPrice.toLocaleString()}원
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            ※ 미화 $150 초과 시 관부가세가 별도 부과될 수 있습니다.
          </p>
        </section>
      </div>

      {/* Fixed Bottom Button - Always visible, high z-index */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-background border-t border-border z-[55] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || (hasAdultItems && !identityVerified)}
          className="w-full h-14 text-base font-bold bg-red-500 hover:bg-red-600"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              처리 중...
            </div>
          ) : hasAdultItems && !identityVerified ? (
            "본인인증 후 결제 가능"
          ) : (
            `${totalPrice.toLocaleString()}원 결제하기`
          )}
        </Button>
      </div>
    </div>
  );
};

export default Checkout;
