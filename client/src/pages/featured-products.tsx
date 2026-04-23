import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Apple, ArrowLeft, ShoppingCart, Heart, Truck, Store } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CartSidebar } from "@/components/cart-sidebar";
import { useState } from "react";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";

export default function FeaturedProducts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Local cart support for unauthenticated users
  const { localCart, addToLocalCart, getCartCount } = useLocalCart();
  const { openCart } = useGlobalCart();

  // Check if user is authenticated
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  // Fetch only featured products
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products", "featured"],
    queryFn: async () => {
      const res = await fetch("/api/products?isFeatured=true", { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
      return res.json();
    },
    retry: false,
  });

  // Fetch cart items
  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
  });

  // Calculate total cart items (server cart + local cart)
  const serverCartCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;
  const cartItemsCount = user ? serverCartCount : getCartCount();

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      return apiRequest('POST', '/api/cart', { productId, quantity });
    },
    onSuccess: () => {
      // Open cart sidebar to show the added item
      openCart();
      
      toast({
        title: "Added to Cart",
        description: "Product has been added to your cart successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
    onError: (error: any) => {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        toast({
          title: "Sign in to add to cart",
          description: "Please sign in to start shopping and add items to your cart.",
        });
        // Auto-redirect to login after a brief delay
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 2000);
        return;
      }
      toast({
        title: "Unable to add to cart",
        description: error.message || "Please try again or sign in to continue shopping.",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = (event: React.MouseEvent, productId: string) => {
    event.preventDefault();
    event.stopPropagation();
    
    const product = Array.isArray(products) ? products.find((p: any) => p.id === productId) : null;
    if (!product) return;

    // Check if user is authenticated
    if (user) {
      // User is logged in, add to server cart
      addToCartMutation.mutate({ productId });
    } else {
      // User not logged in, add to local cart
      addToLocalCart({
        id: productId,
        name: product.name,
        price: product.price
      });
      
      // Open cart sidebar to show the added item
      openCart();
      
      toast({
        title: "Added to Cart",
        description: `${product.name} added successfully! Sign in when ready to checkout.`,
      });
    }
  };

  const handleBackToHome = () => {
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-yellow-50 to-orange-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              onClick={handleBackToHome}
              className="text-fresh-green hover:bg-fresh-green/10"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
            <h1 className="text-2xl font-bold text-fresh-green">Fresh Picks This Week</h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openCart()}
              className="relative text-fresh-green hover:bg-fresh-green/10"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartItemsCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 bg-fruit-orange text-white text-xs">
                  {cartItemsCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            All Featured Products
          </h2>
          <p className="text-lg text-gray-600 mb-2">
            Handpicked seasonal fruits from trusted local vendors
          </p>
          <p className="text-md text-gray-500">
            Fresh produce available for immediate ordering
          </p>
        </div>

        {productsLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-fresh-green"></div>
            <p className="text-gray-600 mt-4 text-lg">Loading featured products...</p>
          </div>
        ) : products && Array.isArray(products) && products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.filter((product: any) => product.isFeatured).map((product: any) => (
              <Card
                key={product.id}
                className="bg-white/90 backdrop-blur-sm border-white/50 shadow-lg hover:shadow-xl hover:bg-white transition-all duration-300 overflow-hidden group"
              >
                <div className="relative overflow-hidden">
                  <div className="w-full h-48 bg-gradient-to-br from-gray-100/50 to-gray-200/50 flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="text-center">
                        <Apple className="h-12 w-12 text-gray-500 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">{product.name}</p>
                      </div>
                    )}
                  </div>
                  <div className="absolute top-2 left-2">
                    {product.isOrganic && (
                      <Badge className="bg-fresh-green text-white">
                        Organic
                      </Badge>
                    )}
                  </div>
                  <div className="absolute top-2 right-2 p-2 bg-white/80 rounded-full">
                    <Heart className="h-4 w-4 text-gray-600" />
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {product.name}
                    </h3>
                    <span className="text-lg font-bold text-fresh-green">
                      ${product.price}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    per {product.unit}
                  </p>
                  <p className="text-sm text-gray-500 mb-3">
                    {product.vendor?.businessName || "Local vendor"} • Available now
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-500">
                      {product.vendor?.deliveryAvailable ? (
                        <>
                          <Truck className="h-3 w-3 mr-1" />
                          <span>Delivery</span>
                        </>
                      ) : (
                        <>
                          <Store className="h-3 w-3 mr-1" />
                          <span>Pickup only</span>
                        </>
                      )}
                    </div>
                    <Button
                      size="sm"
                      className="bg-fresh-green hover:bg-deep-green text-white"
                      disabled={addToCartMutation.isPending}
                      onClick={(e) => handleAddToCart(e, product.id)}
                    >
                      <ShoppingCart className="h-3 w-3 mr-1" />
                      {addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Apple className="h-20 w-20 text-gray-400 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-gray-700 mb-2">
              No featured products available
            </h3>
            <p className="text-gray-600 mb-6">
              Local vendors are preparing their seasonal offerings
            </p>
            <Button 
              onClick={handleBackToHome}
              className="bg-fresh-green hover:bg-deep-green text-white"
            >
              Return to Home
            </Button>
          </div>
        )}

        {/* Back to Home Button */}
        <div className="text-center mt-12">
          <Button 
            onClick={handleBackToHome}
            variant="outline"
            className="bg-white/80 text-fresh-green hover:bg-white border border-fresh-green/20"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </div>

        {/* Cart Sidebar */}
        <CartSidebar open={isCartOpen} onOpenChange={setIsCartOpen} />
      </main>
    </div>
  );
}