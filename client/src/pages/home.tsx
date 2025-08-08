import { useEffect } from "react";
import { useLocation } from "wouter";
import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import FeaturedCategories from "@/components/featured-categories";
import MapAndVendors from "@/components/map-vendors";
import FeaturedProducts from "@/components/featured-products";
import Footer from "@/components/footer";
import LiveChat from "@/components/live-chat";

export default function Home() {
  const [, navigate] = useLocation();

  // Check for post-login actions
  useEffect(() => {
    const postLoginAction = localStorage.getItem('fruitvend_post_login_action');
    
    if (postLoginAction === 'vendor_registration') {
      console.log('Redirecting to vendor registration after login');
      // Clear the action to prevent repeated redirects
      localStorage.removeItem('fruitvend_post_login_action');
      // Navigate to vendor registration
      navigate('/vendor-registration');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50">
      <Navigation />
      <HeroSection />
      <FeaturedProducts />
      <FeaturedCategories />
      <MapAndVendors />
      <Footer />
      <LiveChat recipientType="support" />
    </div>
  );
}
