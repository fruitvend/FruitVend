import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
// TODO: Install @react-native-async-storage/async-storage for persistent cart
// import AsyncStorage from '@react-native-async-storage/async-storage';

interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: string;
  quantity: number;
  unit: string;
  imageUrl?: string;
}

interface CartStore {
  items: CartItem[];
  isLoading: boolean;
  
  // Actions
  addItem: (product: any) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  
  // Computed
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  // TODO: Re-enable persistence when AsyncStorage is available
  // persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      
      addItem: (product) => {
        const items = get().items;
        const existingItem = items.find(item => item.productId === product.id);
        
        if (existingItem) {
          set({
            items: items.map(item =>
              item.productId === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          });
        } else {
          const newItem: CartItem = {
            id: `cart-${Date.now()}-${product.id}`,
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            unit: product.unit,
            imageUrl: product.imageUrl,
          };
          set({ items: [...items, newItem] });
        }
      },
      
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.productId === productId
              ? { ...item, quantity }
              : item
          )
        });
      },
      
      removeItem: (productId) => {
        set({
          items: get().items.filter(item => item.productId !== productId)
        });
      },
      
      clearCart: () => {
        set({ items: [] });
      },
      
      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },
      
      getTotalPrice: () => {
        return get().items.reduce((total, item) => {
          return total + (parseFloat(item.price) * item.quantity);
        }, 0);
      },
    })
    // TODO: Re-enable persistence configuration when AsyncStorage is available
    // {
    //   name: 'fruitvend-cart', // unique name for AsyncStorage key
    //   storage: createJSONStorage(() => AsyncStorage),
    // }
  // )
);