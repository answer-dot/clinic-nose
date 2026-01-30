-- group_buy_participants 테이블에 환불 계좌 정보 컬럼 추가
ALTER TABLE public.group_buy_participants
ADD COLUMN IF NOT EXISTS refund_bank_name text,
ADD COLUMN IF NOT EXISTS refund_account_number text,
ADD COLUMN IF NOT EXISTS refund_account_holder text;

-- orders 테이블에도 환불 계좌 정보 추가 (일반 주문 환불용)
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS refund_bank_name text,
ADD COLUMN IF NOT EXISTS refund_account_number text,
ADD COLUMN IF NOT EXISTS refund_account_holder text;