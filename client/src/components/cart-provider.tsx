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

  // Note: Cart opening logic moved to home.tsx after successful sync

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