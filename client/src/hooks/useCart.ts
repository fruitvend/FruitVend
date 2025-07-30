import { create } from 'zustand';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from './useAuth';

interface CartStore {
  isOpen: boolean;
  toggleCart: () => void;
  closeCart: () => void;
  openCart: () => void;
}

const useCartStore = create<CartStore>((set) => ({
  isOpen: false,
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  closeCart: () => set({ isOpen: false }),
  openCart: () => set({ isOpen: true }),
}));

export function useCart() {
  const { isAuthenticated } = useAuth();
  const { isOpen, toggleCart, closeCart, openCart } = useCartStore();

  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    enabled: isAuthenticated,
  });

  const itemCount = cartItems.reduce((total: number, item: any) => total + item.quantity, 0);

  const cartTotal = cartItems.reduce((total: number, item: any) => {
    const price = parseFloat(item.product?.price || 0);
    return total + (price * item.quantity);
  }, 0);

  return {
    isOpen,
    toggleCart,
    closeCart,
    openCart,
    cartItems,
    itemCount,
    cartTotal: cartTotal.toFixed(2),
  };
}
