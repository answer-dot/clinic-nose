-- products 버킷에 대한 스토리지 정책 추가

-- 누구나 products 이미지를 업로드할 수 있도록 허용
CREATE POLICY "Anyone can upload products images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'products');

-- 누구나 products 이미지를 업데이트할 수 있도록 허용
CREATE POLICY "Anyone can update products images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'products')
WITH CHECK (bucket_id = 'products');

-- 누구나 products 이미지를 삭제할 수 있도록 허용
CREATE POLICY "Anyone can delete products images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'products');