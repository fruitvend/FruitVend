import { create } from 'zustand';

type GlobalCartState = {
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setCartOpen: (open: boolean) => void;
  shouldOpenAfterLogin: boolean;
  setShouldOpenAfterLogin: (should: boolean) => void;
};

export const useGlobalCart = create<GlobalCartState>((set) => ({
  isCartOpen: false,
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  setCartOpen: (open: boolean) => set({ isCartOpen: open }),
  shouldOpenAfterLogin: typeof window !== 'undefined' ? localStorage.getItem('fruitvend_open_cart_after_login') === 'true' : false,
  setShouldOpenAfterLogin: (should: boolean) => {
    console.log('=== GLOBAL CART: setShouldOpenAfterLogin called ===', { should });
    set({ shouldOpenAfterLogin: should });
    if (typeof window !== 'undefined') {
      if (should) {
        localStorage.setItem('fruitvend_open_cart_after_login', 'true');
        console.log('=== GLOBAL CART: Set shouldOpenAfterLogin flag to true ===');
      } else {
        localStorage.removeItem('fruitvend_open_cart_after_login');
        console.log('=== GLOBAL CART: Cleared shouldOpenAfterLogin flag ===');
      }
    }
  },
}));