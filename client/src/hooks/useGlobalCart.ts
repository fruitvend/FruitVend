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
  shouldOpenAfterLogin: false,
  setShouldOpenAfterLogin: (should: boolean) => set({ shouldOpenAfterLogin: should }),
}));