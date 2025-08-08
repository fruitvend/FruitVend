import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, Plus, Minus, Trash2, Apple } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useGlobalCart } from "@/hooks/useGlobalCart";

interface CartSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  localCart: Array<{id: string, name: string, price: string, quantity: number}>;
  onUpdateLocalCart: (cart: Array<{id: string, name: string, price: string, quantity: number}>) => void;
}

export function CartSidebar({ open, onOpenChange, localCart, onUpdateLocalCart }: CartSidebarProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const { setShouldOpenAfterLogin } = useGlobalCart();

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  const { data: serverCartItems = [], isLoading } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
    enabled: !!user,
  });

  // Use server cart if authenticated, otherwise use local cart
  const cartItems = user ? serverCartItems : localCart;
  
  // Debug logging
  console.log('Cart Sidebar Debug:', {
    user: !!user,
    userLoading: isLoading,
    localCart,
    localCartLength: Array.isArray(localCart) ? localCart.length : 0,
    serverCartItems,
    serverCartLength: Array.isArray(serverCartItems) ? serverCartItems.length : 0,
    cartItems,
    cartItemsType: typeof cartItems,
    isArray: Array.isArray(cartItems),
    length: Array.isArray(cartItems) ? cartItems.length : 'not array',
    shouldUseLocal: !user,
    actualCartItemsUsed: user ? 'server' : 'local'
  });
  


  // Update cart item quantity
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ cartItemId, quantity }: { cartItemId: string; quantity: number }) => {
      if (quantity === 0) {
        return apiRequest('DELETE', `/api/cart/${cartItemId}`);
      }
      return apiRequest('PATCH', `/api/cart/${cartItemId}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
    onError: (error: any) => {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        toast({
          title: "Sign in required",
          description: "Please sign in to manage your cart.",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 2000);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update cart item",
        variant: "destructive",
      });
    },
  });

  // Remove item from cart
  const removeItemMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest('DELETE', `/api/cart/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      toast({
        title: "Item removed",
        description: "Product has been removed from your cart.",
      });
    },
    onError: (error: any) => {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        toast({
          title: "Sign in required",
          description: "Please sign in to manage your cart.",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 2000);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to remove item from cart",
        variant: "destructive",
      });
    },
  });

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    if (user) {
      updateQuantityMutation.mutate({ cartItemId: itemId, quantity: newQuantity });
    } else {
      handleLocalQuantityChange(itemId, newQuantity);
    }
  };

  const handleRemoveItem = (itemId: string) => {
    if (user) {
      removeItemMutation.mutate(itemId);
    } else {
      handleLocalQuantityChange(itemId, 0);
    }
  };

  // Handle local cart item changes for unauthenticated users
  const handleLocalCartUpdate = (updatedCart: Array<{id: string, name: string, price: string, quantity: number}>) => {
    if (onUpdateLocalCart) {
      onUpdateLocalCart(updatedCart);
    }
  };

  const handleLocalQuantityChange = (productId: string, newQuantity: number) => {
    if (!user && localCart) {
      if (newQuantity === 0) {
        const updatedCart = localCart.filter(item => item.id !== productId);
        handleLocalCartUpdate(updatedCart);
      } else {
        const updatedCart = localCart.map(item =>
          item.id === productId ? { ...item, quantity: newQuantity } : item
        );
        handleLocalCartUpdate(updatedCart);
      }
    }
  };

  const handleCheckout = () => {
    console.log("=== CHECKOUT BUTTON CLICKED ===", {
      cartItems,
      cartItemsLength: Array.isArray(cartItems) ? cartItems.length : 0,
      user: !!user
    });
    
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      console.log("=== CHECKOUT: Cart is empty, showing toast ===");
      toast({
        title: "Cart is empty",
        description: "Add some products to your cart before checkout.",
      });
      return;
    }
    
    if (!user) {
      console.log("=== CHECKOUT: User not authenticated, preserving cart for OAuth flow ===");
      console.log("=== CHECKOUT: Current cartItems ===", cartItems);
      
      // Preserve current cart state before OAuth redirect
      // Make sure we save exactly what we have in cartItems
      const cartToSave = Array.isArray(cartItems) ? cartItems : [];
      localStorage.setItem('fruitvend_local_cart', JSON.stringify(cartToSave));
      
      // Set flags for checkout flow and cart opening after login
      localStorage.setItem('fruitvend_open_cart_after_login', 'true');
      localStorage.setItem('fruitvend_checkout_flow', 'true');
      
      // Also set the Zustand flag
      setShouldOpenAfterLogin(true);
      
      console.log("=== CHECKOUT: Saved cart to localStorage ===", {
        savedCart: localStorage.getItem('fruitvend_local_cart'),
        openCartFlag: localStorage.getItem('fruitvend_open_cart_after_login'),
        checkoutFlow: localStorage.getItem('fruitvend_checkout_flow')
      });
      
      toast({
        title: "Sign in required",
        description: "Please sign in to complete your purchase.",
      });
      setTimeout(() => {
        console.log("=== CHECKOUT: Redirecting to OAuth login ===");
        window.location.href = "/api/login";
      }, 1500);
    } else {
      // User is authenticated, go to checkout page
      console.log("Navigating to checkout page...");
      onOpenChange(false);
      navigate("/checkout");
    }
  };

  const cartTotal = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => {
    // Handle both server cart items (with product property) and local cart items (with direct price)
    const price = item.product?.price ? parseFloat(item.product.price) : parseFloat(item.price || '0');
    return sum + (price * (item.quantity || 1));
  }, 0) : 0;

  const cartItemsCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:w-96 flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Shopping Cart
            {cartItemsCount > 0 && (
              <Badge variant="secondary">{cartItemsCount} items</Badge>
            )}
          </SheetTitle>
          <SheetDescription>
            Review your items and proceed to checkout
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-auto py-4">
          
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
            </div>
          ) : !Array.isArray(cartItems) || cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Apple className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Your cart is empty</h3>
              <p className="text-gray-500 mb-4">Add some fresh products to get started</p>
              <Button
                onClick={() => onOpenChange(false)}
                variant="outline"
                className="text-fresh-green border-fresh-green hover:bg-fresh-green hover:text-white"
              >
                Continue Shopping
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item: any) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 bg-gray-200 rounded-md flex items-center justify-center">
                    {item.product?.imageUrl ? (
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name || item.name}
                        className="w-full h-full object-cover rounded-md"
                      />
                    ) : (
                      <Apple className="h-6 w-6 text-gray-500" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 truncate">
                      {item.product?.name || item.name || 'Product'}
                    </h4>
                    <p className="text-sm text-gray-500">
                      ${item.product?.price || item.price || 0} {item.product?.unit ? `per ${item.product.unit}` : ''}
                    </p>
                    <p className="text-xs text-gray-400">
                      {item.product?.vendor?.businessName || 'Local vendor'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleQuantityChange(user ? item.id : item.id, (item.quantity || 1) - 1)}
                      disabled={updateQuantityMutation.isPending}
                      className="h-7 w-7 p-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    
                    <span className="w-8 text-center text-sm font-medium">
                      {item.quantity || 1}
                    </span>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleQuantityChange(user ? item.id : item.id, (item.quantity || 1) + 1)}
                      disabled={updateQuantityMutation.isPending}
                      className="h-7 w-7 p-0"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveItem(user ? item.id : item.id)}
                      disabled={removeItemMutation.isPending}
                      className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {Array.isArray(cartItems) && cartItems.length > 0 && (
          <div className="border-t pt-4 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-medium">Total:</span>
              <span className="text-xl font-bold text-fresh-green">
                ${cartTotal.toFixed(2)}
              </span>
            </div>
            
            <Separator />
            
            <div className="space-y-2">
              <Button
                onClick={handleCheckout}
                className="w-full bg-fresh-green hover:bg-deep-green text-white"
                size="lg"
              >
                Proceed to Checkout
              </Button>
              
              <Button
                onClick={() => {
                  onOpenChange(false);
                  if (user) {
                    navigate("/marketplace");
                  }
                }}
                variant="outline"
                className="w-full"
                size="lg"
              >
                Continue Shopping
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}