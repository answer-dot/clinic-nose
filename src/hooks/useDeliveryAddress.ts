import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";

export interface DeliveryAddress {
  id: string;
  name: string;
  phone: string;
  address: string;
  detailAddress?: string;
  zipCode?: string;
  customsCode?: string;
  isDefault: boolean;
  createdAt: number;
}

const STORAGE_KEY_PREFIX = "saved_delivery_addresses_";
const MAX_ADDRESSES = 5;

// 사용자별 스토리지 키 생성
const getStorageKey = (userId: string | null) => {
  if (!userId) return null;
  return `${STORAGE_KEY_PREFIX}${userId}`;
};

// 외부에서 userId를 전달받도록 수정
export const useDeliveryAddress = (userId?: string | null) => {
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const currentUserIdRef = useRef<string | null>(userId ?? null);

  // userId 변경 시 배송지 로드
  useEffect(() => {
    const loadAddressesForUser = (uid: string | null) => {
      currentUserIdRef.current = uid;
      
      if (!uid) {
        // 로그아웃 상태: 빈 배열로 초기화
        setAddresses([]);
        return;
      }

      const storageKey = getStorageKey(uid);
      if (!storageKey) {
        setAddresses([]);
        return;
      }

      const stored = localStorage.getItem(storageKey);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as DeliveryAddress[];
          setAddresses(parsed);
        } catch (error) {
          console.error("Failed to parse addresses:", error);
          localStorage.removeItem(storageKey);
          setAddresses([]);
        }
      } else {
        // 신규 사용자: 빈 배열로 시작
        setAddresses([]);
      }
    };

    loadAddressesForUser(userId ?? null);
  }, [userId]);

  // Save to localStorage (사용자별)
  const saveToStorage = useCallback((updatedAddresses: DeliveryAddress[]) => {
    const storageKey = getStorageKey(currentUserIdRef.current);
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(updatedAddresses));
    }
  }, []);

  // Get default address
  const getDefaultAddress = useCallback((): DeliveryAddress | null => {
    return addresses.find((addr) => addr.isDefault) || addresses[0] || null;
  }, [addresses]);

  // Add new address
  const addAddress = useCallback((address: Omit<DeliveryAddress, "id" | "createdAt">) => {
    setAddresses((prev) => {
      if (prev.length >= MAX_ADDRESSES) {
        toast.error(`배송지는 최대 ${MAX_ADDRESSES}개까지 등록 가능합니다.`);
        return prev;
      }

      const newAddress: DeliveryAddress = {
        ...address,
        id: Date.now().toString(),
        createdAt: Date.now(),
      };

      // If this is set as default, unset others
      let updated = address.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev;

      // If this is the first address, make it default
      if (updated.length === 0) {
        newAddress.isDefault = true;
      }

      updated = [...updated, newAddress];
      saveToStorage(updated);
      toast.success("배송지가 추가되었습니다.");
      return updated;
    });
  }, [saveToStorage]);

  // Update existing address
  const updateAddress = useCallback((id: string, updates: Partial<DeliveryAddress>) => {
    setAddresses((prev) => {
      let updated = prev.map((addr) => {
        if (addr.id === id) {
          return { ...addr, ...updates };
        }
        return addr;
      });

      // If setting as default, unset others
      if (updates.isDefault) {
        updated = updated.map((addr) => ({
          ...addr,
          isDefault: addr.id === id,
        }));
      }

      saveToStorage(updated);
      toast.success("배송지가 수정되었습니다.");
      return updated;
    });
  }, [saveToStorage]);

  // Delete address
  const deleteAddress = useCallback((id: string) => {
    setAddresses((prev) => {
      const deleted = prev.find((a) => a.id === id);
      let updated = prev.filter((addr) => addr.id !== id);

      // If deleted address was default, set first remaining as default
      if (deleted?.isDefault && updated.length > 0) {
        updated = updated.map((addr, idx) => ({
          ...addr,
          isDefault: idx === 0,
        }));
      }

      saveToStorage(updated);
      toast.success("배송지가 삭제되었습니다.");
      return updated;
    });
  }, [saveToStorage]);

  // Set address as default
  const setAsDefault = useCallback((id: string) => {
    setAddresses((prev) => {
      const updated = prev.map((addr) => ({
        ...addr,
        isDefault: addr.id === id,
      }));
      saveToStorage(updated);
      toast.success("기본 배송지로 설정되었습니다.");
      return updated;
    });
  }, [saveToStorage]);

  // Save from checkout (auto-save first order address)
  const saveFromCheckout = useCallback((data: {
    name: string;
    phone: string;
    address: string;
    customsCode?: string;
  }) => {
    // Only save if no addresses exist
    if (addresses.length === 0) {
      addAddress({
        name: data.name,
        phone: data.phone,
        address: data.address,
        customsCode: data.customsCode,
        isDefault: true,
      });
    }
  }, [addresses.length, addAddress]);

  return {
    addresses,
    getDefaultAddress,
    addAddress,
    updateAddress,
    deleteAddress,
    setAsDefault,
    saveFromCheckout,
  };
};
