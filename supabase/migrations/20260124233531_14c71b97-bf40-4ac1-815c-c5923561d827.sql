-- Allow admins to view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Allow admins to delete profiles (for test account cleanup)
CREATE POLICY "Admins can delete profiles"
ON public.profiles
FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Allow admins to view all coupons (for member management)
CREATE POLICY "Admins can view all coupons"
ON public.user_coupons
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Allow admins to insert coupons for any user (manual coupon issuance)
CREATE POLICY "Admins can insert coupons for users"
ON public.user_coupons
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Allow admins to delete coupons (for cleanup)
CREATE POLICY "Admins can delete coupons"
ON public.user_coupons
FOR DELETE
USING (has_role(auth.uid(), 'admin'));