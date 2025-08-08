import { useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import FeaturedCategories from "@/components/featured-categories";
import MapAndVendors from "@/components/map-vendors";
import FeaturedProducts from "@/components/featured-products";
import Footer from "@/components/footer";
import LiveChat from "@/components/live-chat";

export default function Home() {
  const [, navigate] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const { setCartOpen, shouldOpenAfterLogin, setShouldOpenAfterLogin } = useGlobalCart();
  const queryClient = useQueryClient();

  // Sync local cart to server after login
  const syncCartMutation = useMutation({
    mutationFn: async (localCartItems: Array<{productId: string, quantity: number}>) => {
      const promises = localCartItems.map(item => 
        apiRequest('POST', '/api/cart', { productId: item.productId, quantity: item.quantity })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      console.log('Local cart synced to server successfully');
      
      // Open cart if flagged to do so AND it's from checkout flow
      const isCheckoutFlow = localStorage.getItem('fruitvend_checkout_flow');
      if (shouldOpenAfterLogin && isCheckoutFlow) {
        setTimeout(() => {
          console.log('Opening cart after successful sync from checkout flow');
          setCartOpen(true);
          setShouldOpenAfterLogin(false);
          localStorage.removeItem('fruitvend_checkout_flow'); // Clean up checkout flow flag
        }, 500); // Shorter delay since we're in the success callback
      } else if (shouldOpenAfterLogin) {
        // Clear the flag if it's not a checkout flow
        console.log('Cart sync completed but not opening cart (not checkout flow)');
        setShouldOpenAfterLogin(false);
      }
    },
    onError: (error) => {
      console.error('Failed to sync local cart to server:', error);
      // Clear flags on error too
      setShouldOpenAfterLogin(false);
      localStorage.removeItem('fruitvend_checkout_flow');
    }
  });

  // Check for post-login actions and cart sync
  useEffect(() => {
    console.log('Home useEffect triggered:', { authLoading, user: !!user, shouldOpenAfterLogin });
    
    if (!authLoading && user) {
      // Handle vendor registration redirect
      const postLoginAction = localStorage.getItem('fruitvend_post_login_action');
      console.log('Post-login action:', postLoginAction);
      
      if (postLoginAction === 'vendor_registration') {
        console.log('Redirecting to vendor registration after login');
        localStorage.removeItem('fruitvend_post_login_action');
        navigate('/vendor-registration');
        return;
      }

      // Handle cart sync from localStorage to server
      const savedCart = localStorage.getItem('fruitvend_local_cart');
      const checkoutFlow = localStorage.getItem('fruitvend_checkout_flow');
      const openCartFlag = localStorage.getItem('fruitvend_open_cart_after_login');
      
      console.log('Cart sync debug:', {
        savedCart,
        checkoutFlow,
        openCartFlag,
        shouldOpenAfterLogin
      });
      
      if (savedCart) {
        try {
          const localCart = JSON.parse(savedCart);
          console.log('Parsed local cart:', localCart);
          if (Array.isArray(localCart) && localCart.length > 0) {
            console.log('Syncing local cart to server for authenticated user:', localCart);
            // Transform local cart format to server format - use productId instead of id
            const cartItems = localCart.map(item => ({
              productId: item.id,
              quantity: item.quantity || 1
            }));
            
            console.log('Transformed cart items for server:', cartItems);
            syncCartMutation.mutate(cartItems);
            
            // Clear local cart after sync to prevent duplicates
            localStorage.removeItem('fruitvend_local_cart');
          } else {
            console.log('Local cart is empty or invalid:', localCart);
          }
        } catch (error) {
          console.error('Error parsing local cart:', error);
        }
      } else {
        console.log('No local cart found in localStorage');
        
        // If no cart to sync but flags are set, clear them
        if (shouldOpenAfterLogin || checkoutFlow || openCartFlag) {
          console.log('Clearing flags since no cart to sync');
          setShouldOpenAfterLogin(false);
          localStorage.removeItem('fruitvend_checkout_flow');
          localStorage.removeItem('fruitvend_open_cart_after_login');
        }
      }
    }
  }, [user, authLoading, navigate, syncCartMutation, shouldOpenAfterLogin, setCartOpen, setShouldOpenAfterLogin]);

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
