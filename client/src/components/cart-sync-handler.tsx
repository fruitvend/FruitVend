import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export function CartSyncHandler() {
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
      const openCartFlag = localStorage.getItem('fruitvend_open_cart_after_login');
      
      console.log('=== Cart sync success, checking cart opening logic ===', {
        shouldOpenAfterLogin,
        isCheckoutFlow,
        openCartFlag
      });
      
      // Open cart automatically if it's from checkout flow OR if there were items synced
      if ((shouldOpenAfterLogin || openCartFlag) && isCheckoutFlow) {
        setTimeout(() => {
          console.log('=== Opening cart after successful sync from checkout flow ===');
          setCartOpen(true);
          setShouldOpenAfterLogin(false);
          localStorage.removeItem('fruitvend_checkout_flow');
          localStorage.removeItem('fruitvend_open_cart_after_login');
        }, 1000);
      } else if (shouldOpenAfterLogin || openCartFlag) {
        console.log('=== Cart sync completed but not opening cart (not checkout flow) ===');
        setShouldOpenAfterLogin(false);
        localStorage.removeItem('fruitvend_open_cart_after_login');
      } else {
        // Even without checkout flow flags, if we synced items, clean up
        console.log('=== Cart synced without checkout flow flags, cleaning up ===');
        localStorage.removeItem('fruitvend_checkout_flow');
        localStorage.removeItem('fruitvend_open_cart_after_login');
      }
    },
    onError: (error) => {
      console.error('Failed to sync local cart to server:', error);
      // Clear flags on error too
      setShouldOpenAfterLogin(false);
      localStorage.removeItem('fruitvend_checkout_flow');
    }
  });

  // Global cart sync effect - runs on every auth state change
  useEffect(() => {
    console.log('=== CartSyncHandler useEffect triggered ===', { 
      authLoading, 
      user: !!user, 
      shouldOpenAfterLogin,
      userId: user?.id
    });
    
    // Always log current localStorage state for debugging
    const savedCart = localStorage.getItem('fruitvend_local_cart');
    const checkoutFlow = localStorage.getItem('fruitvend_checkout_flow');
    const openCartFlag = localStorage.getItem('fruitvend_open_cart_after_login');
    
    console.log('=== Current localStorage state ===', {
      savedCart,
      checkoutFlow,
      openCartFlag,
      shouldOpenAfterLogin
    });
    
    if (!authLoading && user) {
      console.log('=== User is authenticated, processing cart sync ===');
      
      // ALWAYS sync cart if there's a saved cart, regardless of flags
      if (savedCart) {
        console.log('=== Found saved cart, will sync regardless of checkout flow flags ===');
        try {
          const localCart = JSON.parse(savedCart);
          console.log('=== Parsed local cart ===', localCart);
          if (Array.isArray(localCart) && localCart.length > 0) {
            console.log('=== Syncing local cart to server ===', localCart);
            // Transform local cart format to server format - use productId instead of id
            const cartItems = localCart.map(item => ({
              productId: item.id,
              quantity: item.quantity || 1
            }));
            
            console.log('=== Transformed cart items for server ===', cartItems);
            syncCartMutation.mutate(cartItems);
            
            // Clear local cart after sync to prevent duplicates
            localStorage.removeItem('fruitvend_local_cart');
            console.log('=== Removed local cart from localStorage after sync ===');
          } else {
            console.log('=== Local cart is empty or invalid ===', localCart);
          }
        } catch (error) {
          console.error('=== Error parsing local cart ===', error);
        }
      } else {
        console.log('=== No local cart found in localStorage ===');
        
        // If no cart to sync but flags are set, clear them
        if (shouldOpenAfterLogin || checkoutFlow || openCartFlag) {
          console.log('=== Clearing flags since no cart to sync ===');
          setShouldOpenAfterLogin(false);
          localStorage.removeItem('fruitvend_checkout_flow');
          localStorage.removeItem('fruitvend_open_cart_after_login');
        }
      }
    }
  }, [user, authLoading, syncCartMutation, shouldOpenAfterLogin, setCartOpen, setShouldOpenAfterLogin]);

  // This component doesn't render anything, it just handles side effects
  return null;
}