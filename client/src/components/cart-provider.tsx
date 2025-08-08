import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import { CartSidebar } from "@/components/cart-sidebar";
import { useQuery } from "@tanstack/react-query";

interface CartProviderProps {
  children: React.ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { localCart, setLocalCart, updateLocalCartQuantity, clearLocalCart, getCartCount } = useLocalCart();
  const { isCartOpen, setCartOpen, shouldOpenAfterLogin, setShouldOpenAfterLogin } = useGlobalCart();

  // Check if user just logged in and has items in local cart
  useEffect(() => {
    if (!authLoading && user && shouldOpenAfterLogin) {
      // User just logged in, open cart sidebar
      setCartOpen(true);
      setShouldOpenAfterLogin(false);
    }
  }, [user, authLoading, shouldOpenAfterLogin, setCartOpen, setShouldOpenAfterLogin]);

  return (
    <>
      {children}
      <CartSidebar
        open={isCartOpen}
        onOpenChange={setCartOpen}
        localCart={localCart}
        onUpdateLocalCart={setLocalCart}
      />
    </>
  );
}