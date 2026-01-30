-- Insert sample FAQ data for demonstration
INSERT INTO public.faqs (question, answer, category, display_order, is_active)
VALUES 
  (
    '통관고유부호는 어디서 발급받나요?',
    '관세청 유니패스(UNI-PASS) 홈페이지에서 본인인증 후 즉시 발급 가능합니다. 발급받은 통관고유부호는 주문 시 입력해주시면 됩니다.',
    'shipping',
    1,
    true
  ),
  (
    '배송 기간은 얼마나 걸리나요?',
    '일본 현지 배송 및 국제 운송을 포함하여 영업일 기준 보통 5~7일 정도 소요됩니다. 통관 상황에 따라 1~2일 추가될 수 있습니다.',
    'shipping',
    2,
    true
  ),
  (
    '주문 취소는 언제까지 가능한가요?',
    '''상품 준비중'' 단계 이전까지만 가능하며, 현지 구매가 완료된 이후에는 취소가 어려울 수 있습니다. 취소를 원하시면 가능한 빨리 고객센터로 연락 부탁드립니다.',
    'cancel',
    3,
    true
  )
ON CONFLICT DO NOTHING;