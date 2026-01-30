/**
 * 주문 완료 알림 시스템 - 확장 가능한 구조
 * 
 * 이 훅은 주문 완료 시 외부 API(웹훅, 알림톡, SMS 등)로 데이터를 전송할 수 있는
 * 확장 가능한 구조를 제공합니다.
 * 
 * 현재는 콘솔 로깅만 수행하며, 실제 연동 시 각 provider의 sendNotification을
 * 구현하면 됩니다.
 */

export interface OrderNotificationData {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  totalPrice: number;
  shippingAddress?: string;
  customsCode?: string;
  createdAt: string;
}

export interface NotificationProvider {
  id: string;
  name: string;
  enabled: boolean;
  sendNotification: (data: OrderNotificationData) => Promise<boolean>;
}

// 알림톡 Provider (향후 구현)
const kakaoAlimtalkProvider: NotificationProvider = {
  id: 'kakao_alimtalk',
  name: '카카오 알림톡',
  enabled: false, // 프리미엄 기능 - 기본 비활성화
  sendNotification: async (data: OrderNotificationData) => {
    // TODO: 카카오 알림톡 API 연동
    // 필요한 설정: KAKAO_ALIMTALK_API_KEY, KAKAO_SENDER_KEY, TEMPLATE_CODE
    console.log('[알림톡 미구현]', data);
    return false;
  }
};

// SMS Provider (향후 구현)
const smsProvider: NotificationProvider = {
  id: 'sms',
  name: 'SMS 자동 발송',
  enabled: false, // 프리미엄 기능 - 기본 비활성화
  sendNotification: async (data: OrderNotificationData) => {
    // TODO: SMS API 연동 (예: NHN Cloud, CoolSMS 등)
    // 필요한 설정: SMS_API_KEY, SMS_SECRET, SMS_SENDER_NUMBER
    console.log('[SMS 미구현]', data);
    return false;
  }
};

// Webhook Provider (향후 구현)
const webhookProvider: NotificationProvider = {
  id: 'webhook',
  name: '웹훅 알림',
  enabled: false, // 프리미엄 기능 - 기본 비활성화
  sendNotification: async (data: OrderNotificationData) => {
    // TODO: 외부 웹훅 URL로 POST 요청
    // 필요한 설정: WEBHOOK_URL, WEBHOOK_SECRET
    console.log('[웹훅 미구현]', data);
    return false;
  }
};

// 등록된 알림 제공자 목록
const notificationProviders: NotificationProvider[] = [
  kakaoAlimtalkProvider,
  smsProvider,
  webhookProvider,
];

/**
 * 주문 완료 알림을 모든 활성화된 provider에게 전송
 */
export const sendOrderNotifications = async (data: OrderNotificationData): Promise<void> => {
  console.log('[OrderNotificationService] 주문 알림 시작:', data.orderNumber);
  
  const enabledProviders = notificationProviders.filter(p => p.enabled);
  
  if (enabledProviders.length === 0) {
    console.log('[OrderNotificationService] 활성화된 알림 서비스가 없습니다.');
    return;
  }
  
  const results = await Promise.allSettled(
    enabledProviders.map(provider => 
      provider.sendNotification(data)
        .then(success => ({ provider: provider.name, success }))
        .catch(error => ({ provider: provider.name, success: false, error }))
    )
  );
  
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      console.log(`[OrderNotificationService] ${enabledProviders[index].name}: ${result.value.success ? '성공' : '실패'}`);
    } else {
      console.error(`[OrderNotificationService] ${enabledProviders[index].name}: 오류`, result.reason);
    }
  });
};

/**
 * 현재 등록된 알림 제공자 목록 반환
 */
export const getNotificationProviders = (): NotificationProvider[] => {
  return notificationProviders;
};

/**
 * 특정 provider 활성화/비활성화 (향후 설정 연동용)
 */
export const setProviderEnabled = (providerId: string, enabled: boolean): void => {
  const provider = notificationProviders.find(p => p.id === providerId);
  if (provider) {
    provider.enabled = enabled;
    console.log(`[OrderNotificationService] ${provider.name}: ${enabled ? '활성화' : '비활성화'}`);
  }
};

// 훅으로 사용할 수 있는 wrapper
export const useOrderNotificationService = () => {
  return {
    sendOrderNotifications,
    getNotificationProviders,
    setProviderEnabled,
  };
};
