import { useState, useEffect } from "react";

export type LocalCartItem = {
  id: string;
  name: string;
  price: string;
  quantity: number;
};

const CART_STORAGE_KEY = 'fruitvend_local_cart';

export function useLocalCart() {
  const [localCart, setLocalCart] = useState<LocalCartItem[]>([]);

  // Function to load cart from localStorage
  const loadCartFromStorage = () => {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        setLocalCart(Array.isArray(parsed) ? parsed : []);
      } catch (e) {
        console.log('Error loading local cart:', e);
        setLocalCart([]);
      }
    } else {
      setLocalCart([]);
    }
  };

  // Load cart from localStorage on mount
  useEffect(() => {
    loadCartFromStorage();
  }, []);

  // Listen for custom cart update events
  useEffect(() => {
    const handleCartUpdate = () => {
      loadCartFromStorage();
    };
    
    window.addEventListener('localCartUpdated', handleCartUpdate);
    return () => window.removeEventListener('localCartUpdated', handleCartUpdate);
  }, []);

  // Listen for custom cart update events
  useEffect(() => {
    const handleCartUpdate = () => {
      loadCartFromStorage();
    };
    
    window.addEventListener('localCartUpdated', handleCartUpdate);
    return () => window.removeEventListener('localCartUpdated', handleCartUpdate);
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (localCart.length > 0) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(localCart));
    } else {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, [localCart]);

  const addToLocalCart = (product: { id: string; name: string; price: string }) => {
    console.log('useLocalCart: addToLocalCart called with:', product);
    console.log('useLocalCart: current localCart before update:', localCart);
    
    setLocalCart(prev => {
      console.log('useLocalCart: prev state in setter:', prev);
      const existingItem = prev.find(item => item.id === product.id);
      
      let newCart;
      if (existingItem) {
        newCart = prev.map(item =>
          item.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        newCart = [...prev, {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1
        }];
      }
      
      console.log('useLocalCart: new cart state:', newCart);
      return newCart;
    });
  };

  const updateLocalCartQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity === 0) {
      setLocalCart(prev => prev.filter(item => item.id !== productId));
    } else {
      setLocalCart(prev => prev.map(item =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const clearLocalCart = () => {
    setLocalCart([]);
    localStorage.removeItem(CART_STORAGE_KEY);
  };

  const getCartCount = () => {
    return localCart.reduce((sum, item) => sum + item.quantity, 0);
  };

  return {
    localCart,
    setLocalCart,
    addToLocalCart,
    updateLocalCartQuantity,
    clearLocalCart,
    getCartCount
  };
}