import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import FeaturedCategories from "@/components/featured-categories";
import MapAndVendors from "@/components/map-vendors";
import FeaturedProducts from "@/components/featured-products";
import Footer from "@/components/footer";
import CartSidebar from "@/components/cart-sidebar";
import LiveChat from "@/components/live-chat";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50">
      <Navigation />
      <HeroSection />
      <FeaturedCategories />
      <MapAndVendors />
      <FeaturedProducts />
      <Footer />
      <CartSidebar />
      <LiveChat recipientType="support" />
    </div>
  );
}
