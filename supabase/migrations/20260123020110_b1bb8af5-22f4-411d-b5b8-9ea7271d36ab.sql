-- First, get the 식품 parent category ID and create subcategories
DO $$
DECLARE
  food_parent_id uuid;
  anju_id uuid;
  snack_id uuid;
  candy_id uuid;
  ramen_id uuid;
BEGIN
  -- Get or create 식품 parent category
  SELECT id INTO food_parent_id FROM categories WHERE name = '식품' AND parent_id IS NULL LIMIT 1;
  
  -- If no 식품 category exists, create it
  IF food_parent_id IS NULL THEN
    INSERT INTO categories (name, path, description, display_order, is_active, parent_id)
    VALUES ('식품', '/category/food', '일본 식품 직구', 4, true, NULL)
    RETURNING id INTO food_parent_id;
  END IF;

  -- Create 4 subcategories under 식품
  -- 1. 안주
  INSERT INTO categories (name, path, description, display_order, is_active, parent_id)
  VALUES ('안주', '/category/food/anju', '맥주와 함께! 일본식 안주', 1, true, food_parent_id)
  ON CONFLICT DO NOTHING
  RETURNING id INTO anju_id;
  
  IF anju_id IS NULL THEN
    SELECT id INTO anju_id FROM categories WHERE name = '안주' AND parent_id = food_parent_id LIMIT 1;
  END IF;

  -- 2. 과자
  INSERT INTO categories (name, path, description, display_order, is_active, parent_id)
  VALUES ('과자', '/category/food/snacks', '바삭바삭 일본 과자', 2, true, food_parent_id)
  ON CONFLICT DO NOTHING
  RETURNING id INTO snack_id;
  
  IF snack_id IS NULL THEN
    SELECT id INTO snack_id FROM categories WHERE name = '과자' AND parent_id = food_parent_id LIMIT 1;
  END IF;

  -- 3. 젤리/캔디
  INSERT INTO categories (name, path, description, display_order, is_active, parent_id)
  VALUES ('젤리/캔디', '/category/food/candy', '달콤한 일본 젤리와 캔디', 3, true, food_parent_id)
  ON CONFLICT DO NOTHING
  RETURNING id INTO candy_id;
  
  IF candy_id IS NULL THEN
    SELECT id INTO candy_id FROM categories WHERE name = '젤리/캔디' AND parent_id = food_parent_id LIMIT 1;
  END IF;

  -- 4. 라면/간편식
  INSERT INTO categories (name, path, description, display_order, is_active, parent_id)
  VALUES ('라면/간편식', '/category/food/ramen', '간편하게 즐기는 일본 라면', 4, true, food_parent_id)
  ON CONFLICT DO NOTHING
  RETURNING id INTO ramen_id;
  
  IF ramen_id IS NULL THEN
    SELECT id INTO ramen_id FROM categories WHERE name = '라면/간편식' AND parent_id = food_parent_id LIMIT 1;
  END IF;
END $$;

-- Insert sample products for each subcategory
-- 안주 products
INSERT INTO products (name, brand, category, description, original_price, sale_price, discount, badge, image_url, is_adult)
VALUES 
  ('닛신 치킨라멘 오징어맛 안주 세트', '닛신', '안주', '바삭한 오징어 스낵과 라면의 콜라보', 15000, 12800, 15, 'NEW', 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=400', false),
  ('카키노타네 와사비맛', '카메다', '안주', '매콤한 와사비와 바삭한 식감', 8900, 7500, 16, 'HOT', 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=400', false),
  ('에다마메 소금구이', '미츠칸', '안주', '고소한 에다마메 안주', 6500, 5900, 9, '', 'https://images.unsplash.com/photo-1615361200141-f45961bc542d?w=400', false),
  ('삿포로 프리미엄 땅콩믹스', '삿포로', '안주', '맥주 안주의 정석', 9800, 8500, 13, 'BEST', 'https://images.unsplash.com/photo-1536591375637-4f7f84d59bb3?w=400', false)
ON CONFLICT DO NOTHING;

-- 과자 products
INSERT INTO products (name, brand, category, description, original_price, sale_price, discount, badge, image_url, is_adult)
VALUES 
  ('포키 딸기맛 한정판', '글리코', '과자', '상큼한 딸기 초콜릿 포키', 4500, 3900, 13, 'NEW,HOT', 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400', false),
  ('도쿄바나나 오리지널', '도쿄바나나', '과자', '도쿄 대표 기념품', 25000, 21000, 16, 'BEST', 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=400', false),
  ('칼비 감자칩 노리시오', '칼비', '과자', '김과 소금의 조화', 3200, 2800, 13, '', 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400', false),
  ('킷캣 말차맛', '네슬레', '과자', '교토 우지 말차 사용', 12000, 9900, 18, 'HOT', 'https://images.unsplash.com/photo-1582176604856-e824b4736522?w=400', false)
ON CONFLICT DO NOTHING;

-- 젤리/캔디 products
INSERT INTO products (name, brand, category, description, original_price, sale_price, discount, badge, image_url, is_adult)
VALUES 
  ('카스가이 복숭아 젤리', '카스가이', '젤리/캔디', '과즙 가득 복숭아 젤리', 5500, 4800, 13, 'NEW', 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=400', false),
  ('Hi-Chew 포도맛 대용량', '모리나가', '젤리/캔디', '쫄깃한 과일 츄잉캔디', 8900, 7500, 16, 'BEST', 'https://images.unsplash.com/photo-1581798269097-25d7a0abb0ca?w=400', false),
  ('밀키 캔디 오리지널', '후지야', '젤리/캔디', '부드러운 밀크 캔디', 4200, 3600, 14, '', 'https://images.unsplash.com/photo-1575224300306-1b8da36134ec?w=400', false),
  ('퓨레구미 레몬맛', '카바야', '젤리/캔디', '상큼한 레몬 구미 젤리', 3800, 3200, 16, 'HOT', 'https://images.unsplash.com/photo-1601542086438-3eba60b3e4e9?w=400', false)
ON CONFLICT DO NOTHING;

-- 라면/간편식 products
INSERT INTO products (name, brand, category, description, original_price, sale_price, discount, badge, image_url, is_adult)
VALUES 
  ('잇푸도 하카타 돈코츠 라멘', '잇푸도', '라면/간편식', '본격 하카타 스타일 라멘', 6800, 5900, 13, 'BEST,HOT', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400', false),
  ('닛신 UFO 야키소바', '닛신', '라면/간편식', '철판 볶음면의 맛', 3500, 2900, 17, 'NEW', 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=400', false),
  ('마루짱 세이멘 쇼유라멘', '마루짱', '라면/간편식', '진한 간장 맛 생라면', 4200, 3500, 17, '', 'https://images.unsplash.com/photo-1614563637806-1d0e645e0940?w=400', false),
  ('스가키야 미소 라멘', '스가키야', '라면/간편식', '나고야 명물 미소 라멘', 5500, 4800, 13, 'HOT', 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?w=400', false)
ON CONFLICT DO NOTHING;