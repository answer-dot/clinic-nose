import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { NavVisibilityProvider } from "@/contexts/NavVisibilityContext";
import MainLayout from "@/components/MainLayout";
import Index from "./pages/Index";
import Search from "./pages/Search";
import ProductDetail from "./pages/ProductDetail";
import Category from "./pages/Category";
import Events from "./pages/Events";
import NewPage from "./pages/NewPage";
import FoodPage from "./pages/FoodPage";
import GroupBuyPage from "./pages/GroupBuyPage";
import GroupBuyDetail from "./pages/GroupBuyDetail";


import Profile from "./pages/Profile";
import MyInquiries from "./pages/MyInquiries";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Auth from "./pages/Auth";
import Orders from "./pages/Orders";
import Wishlist from "./pages/Wishlist";
import Cart from "./pages/Cart";
import Settings from "./pages/Settings";
import DeliveryAddresses from "./pages/DeliveryAddresses";
import PaymentMethods from "./pages/PaymentMethods";
import { AdminLayout } from "./components/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import AdminEvents from "./pages/AdminEvents";
import AdminGroupBuy from "./pages/AdminGroupBuy";
import AdminKeywords from "./pages/AdminKeywords";
import AdminBanners from "./pages/AdminBanners";
import AdminCategories from "./pages/AdminCategories";
import AdminNotices from "./pages/AdminNotices";
import AdminFaqs from "./pages/AdminFaqs";
import AdminSettings from "./pages/AdminSettings";
import AdminCoupons from "./pages/AdminCoupons";
import AdminInquiries from "./pages/AdminInquiries";
import AdminMembers from "./pages/AdminMembers";
import AdminReviews from "./pages/AdminReviews";
import AdminImageRecovery from "./pages/AdminImageRecovery";

import Notices from "./pages/Notices";
import FAQ from "./pages/FAQ";
import Support from "./pages/Support";
import Inquiry from "./pages/Inquiry";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import UsageGuide from "./pages/UsageGuide";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavVisibilityProvider>
              <Toaster />
              <Sonner />
            <Routes>
              {/* Public routes with split layout */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<Index />} />
                <Route path="/search" element={<Search />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/category/event" element={<Events />} />
                <Route path="/category/new" element={<NewPage />} />
                <Route path="/category/food" element={<FoodPage />} />
                <Route path="/category/food/:subcategory" element={<FoodPage />} />
                <Route path="/category/group-buy" element={<GroupBuyPage />} />
                
                
                {/* 중분류 라우트 - 소분류 칩 클릭 시 이동 */}
                <Route path="/category/:name/:subcategory" element={<Category />} />
                <Route path="/category/:name" element={<Category />} />
                <Route path="/events" element={<Events />} />
                <Route path="/group-buy" element={<GroupBuyPage />} />
                <Route path="/group-buy/:id" element={<GroupBuyDetail />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/order-success" element={<OrderSuccess />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/delivery-addresses" element={<DeliveryAddresses />} />
                <Route path="/payment-methods" element={<PaymentMethods />} />
                <Route path="/notices" element={<Notices />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/support" element={<Support />} />
                <Route path="/inquiry" element={<Inquiry />} />
                <Route path="/my-inquiries" element={<MyInquiries />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/usage-guide" element={<UsageGuide />} />
              </Route>
              {/* Admin routes with sidebar layout */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="reviews" element={<AdminReviews />} />
                <Route path="members" element={<AdminMembers />} />
                <Route path="events" element={<AdminEvents />} />
                <Route path="group-buy" element={<AdminGroupBuy />} />
                
                <Route path="keywords" element={<AdminKeywords />} />
                <Route path="banners" element={<AdminBanners />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="notices" element={<AdminNotices />} />
                <Route path="faqs" element={<AdminFaqs />} />
                <Route path="inquiries" element={<AdminInquiries />} />
                <Route path="coupons" element={<AdminCoupons />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="image-recovery" element={<AdminImageRecovery />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
            </NavVisibilityProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
