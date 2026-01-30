-- Create reviews table
CREATE TABLE public.reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  content TEXT NOT NULL,
  image_url TEXT,
  points_awarded INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_points table for tracking user point balances
CREATE TABLE public.user_points (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  total_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create point_transactions table for point history
CREATE TABLE public.point_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  amount INTEGER NOT NULL,
  transaction_type TEXT NOT NULL DEFAULT 'review',
  description TEXT,
  review_id UUID REFERENCES public.reviews(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;

-- Reviews policies
CREATE POLICY "Reviews are viewable by everyone" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert reviews" ON public.reviews FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update their own reviews" ON public.reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reviews" ON public.reviews FOR DELETE USING (auth.uid() = user_id);

-- User points policies
CREATE POLICY "Users can view their own points" ON public.user_points FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert user points" ON public.user_points FOR INSERT WITH CHECK (true);
CREATE POLICY "System can update user points" ON public.user_points FOR UPDATE USING (true);

-- Point transactions policies
CREATE POLICY "Users can view their own transactions" ON public.point_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert transactions" ON public.point_transactions FOR INSERT WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_points_updated_at BEFORE UPDATE ON public.user_points FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to award points for review
CREATE OR REPLACE FUNCTION public.award_review_points(
  p_user_id UUID,
  p_review_id UUID,
  p_has_image BOOLEAN
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_text_points INTEGER;
  v_photo_points INTEGER;
  v_points_to_award INTEGER;
BEGIN
  -- Get point settings from site_settings
  SELECT COALESCE(NULLIF(value, '')::INTEGER, 500) INTO v_text_points
  FROM site_settings WHERE key = 'review_text_points';
  
  SELECT COALESCE(NULLIF(value, '')::INTEGER, 1500) INTO v_photo_points
  FROM site_settings WHERE key = 'review_photo_points';
  
  -- Default values if not set
  v_text_points := COALESCE(v_text_points, 500);
  v_photo_points := COALESCE(v_photo_points, 1500);
  
  -- Determine points to award
  IF p_has_image THEN
    v_points_to_award := v_photo_points;
  ELSE
    v_points_to_award := v_text_points;
  END IF;
  
  -- Update review with points awarded
  UPDATE reviews SET points_awarded = v_points_to_award WHERE id = p_review_id;
  
  -- Insert or update user points
  INSERT INTO user_points (user_id, total_points)
  VALUES (p_user_id, v_points_to_award)
  ON CONFLICT (user_id)
  DO UPDATE SET total_points = user_points.total_points + v_points_to_award, updated_at = now();
  
  -- Record transaction
  INSERT INTO point_transactions (user_id, amount, transaction_type, description, review_id)
  VALUES (
    p_user_id, 
    v_points_to_award, 
    CASE WHEN p_has_image THEN 'photo_review' ELSE 'text_review' END,
    CASE WHEN p_has_image THEN '포토 후기 작성 포인트' ELSE '텍스트 후기 작성 포인트' END,
    p_review_id
  );
  
  RETURN v_points_to_award;
END;
$$;