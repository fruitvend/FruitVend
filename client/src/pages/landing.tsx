import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Apple, Users, MapPin, ShoppingCart, AlertCircle, Heart, Truck, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";

export default function Landing() {
  const [authError, setAuthError] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch featured products for preview (publicly accessible)
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products"],
    retry: false, // Don't retry if unauthorized
  });

  // Fetch user and cart items
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
  });

  // Use global cart hooks
  const { localCart, addToLocalCart, getCartCount } = useLocalCart();
  const { openCart, setShouldOpenAfterLogin } = useGlobalCart();

  // Calculate total cart items (server cart + local cart)
  const serverCartCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;
  const cartItemsCount = user ? serverCartCount : getCartCount();





  // Add to cart mutation for authenticated users
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      return apiRequest('POST', '/api/cart', { productId, quantity });
    },
    onSuccess: (data, variables) => {
      const product = Array.isArray(products) ? products.find((p: any) => p.id === variables.productId) : null;
      toast({
        title: "Added to Cart",
        description: `${product?.name || 'Product'} added successfully! Continue shopping or checkout when ready.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
    onError: (error: any) => {
      console.log("Cart error:", error);
      toast({
        title: "Unable to add to cart",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });
  
  useEffect(() => {
    // Check for authentication errors in URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    const details = urlParams.get('details');
    
    if (error) {
      const message = urlParams.get('message');
      
      switch (error) {
        case 'auth_failed':
          setAuthError(`Authentication failed: ${details || 'Please try again'}`);
          break;
        case 'auth_callback_failed':
          setAuthError('Login callback failed. Please try logging in again. If this problem persists, try clearing your browser cache or using an incognito/private window.');
          break;
        case 'callback_failed':
          setAuthError(message || `Login completion failed: ${details || 'Please try again'}`);
          break;
        case 'auth_cancelled':
          setAuthError(message || 'Login was cancelled. Please try again if you want to access FruitVend.');
          break;
        default:
          setAuthError('An authentication error occurred. Please try again.');
      }
      
      // Clear the error parameters from URL after showing the message
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  const handleLogin = () => {
    console.log("FruitVend: Initiating login...");
    console.log("FruitVend: Current URL:", window.location.href);
    console.log("FruitVend: Redirecting to /api/login");
    
    // Clear any existing auth errors
    setAuthError(null);
    
    // If user has items in cart, set flag to open cart after login
    if (getCartCount() > 0) {
      setShouldOpenAfterLogin(true);
    }
    
    try {
      window.location.href = "/api/login";
    } catch (error) {
      console.error("FruitVend: Error during login redirect:", error);
      setAuthError("Failed to start login process. Please try again.");
    }
  };

  const handleAddToCart = (event: React.MouseEvent, productId: string) => {
    event.preventDefault();
    event.stopPropagation();
    
    console.log('Add to Cart clicked - Product ID:', productId, 'User authenticated:', !!user);
    
    const product = Array.isArray(products) ? products.find((p: any) => p.id === productId) : null;
    console.log('Product found:', product);
    
    if (!product) {
      console.error('Product not found for ID:', productId);
      return;
    }

    // Check if user is authenticated
    if (user) {
      console.log('Adding to server cart for authenticated user');
      // User is logged in, add to server cart
      addToCartMutation.mutate({ productId });
    } else {
      console.log('Adding to local cart for guest user');
      // User not logged in, add to local cart
      addToLocalCart({
        id: productId,
        name: product.name,
        price: product.price
      });
      
      console.log('Local cart updated, current local cart:', localCart);
      
      toast({
        title: "Added to Cart",
        description: `${product.name} added successfully! Sign in when ready to checkout.`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-fresh-green to-deep-green">
      {/* Header */}
      <header className="bg-white/15 backdrop-blur-sm border-b border-white/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Apple className="h-8 w-8 text-fresh-green mr-2" />
              <span className="text-xl font-bold text-fresh-green">FruitVend</span>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openCart()}
                className="relative bg-white/80 text-fresh-green hover:bg-white"
              >
                <ShoppingCart className="h-5 w-5" />
                {cartItemsCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 bg-fruit-orange text-white text-xs">
                    {cartItemsCount}
                  </Badge>
                )}
              </Button>
              <Button 
                onClick={handleLogin}
                className="bg-white text-fresh-green hover:bg-gray-100"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {/* Authentication Error Alert */}
        {authError && (
          <div className="mb-8">
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {authError}
                <br />
                <span className="text-sm text-red-600 mt-2 block">
                  If this problem persists, try clearing your browser cache or using an incognito/private window.
                </span>
              </AlertDescription>
            </Alert>
            <div className="text-center mt-4">
              <Button 
                onClick={() => window.location.href = "/auth-help"}
                variant="outline"
                className="bg-white/80 hover:bg-white"
              >
                Need Help Signing In?
              </Button>
              <Button 
                onClick={() => window.location.href = "/auth-test"}
                variant="outline"
                className="bg-white/60 hover:bg-white/80 ml-4"
              >
                Test Authentication
              </Button>
            </div>
          </div>
        )}
        <div className="text-center mb-16">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6 drop-shadow-lg">
            <span className="text-gray-700" style={{ textShadow: '2px 2px 4px rgba(255,255,255,0.8), 0px 0px 8px rgba(255,255,255,0.4)' }}>
              Fresh Fruits from
            </span>
            <span className="text-fruit-yellow block drop-shadow-lg">Local Growers</span>
          </h1>
          <p className="text-xl text-white mb-8 max-w-3xl mx-auto" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0px 0px 8px rgba(0,0,0,0.5)' }}>
            Discover the freshest fruits from local growers and vendors in your area.
            <br />
            Support your community while enjoying the best seasonal produce.
          </p>
          {/* Fresh Picks This Week Section */}
          <div className="mb-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-800 mb-4">
                Fresh Picks This Week
              </h2>
              <p className="text-lg text-gray-700 mb-4">
                Handpicked seasonal fruits from trusted local vendors
              </p>
              <p className="text-md text-gray-600">
                Fresh produce available for immediate ordering
              </p>
            </div>
            
            {productsLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
                <p className="text-gray-600 mt-4">Loading featured products...</p>
              </div>
            ) : products && Array.isArray(products) && products.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products.filter((product: any) => product.isFeatured).slice(0, 6).map((product: any) => (
                    <Card
                      key={product.id}
                      className="bg-white/25 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/30 transition-all duration-300 overflow-hidden group"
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
                <div className="text-center mt-8">
                  <Button
                    onClick={() => window.location.href = '/featured-products'}
                    className="bg-white/80 text-fresh-green hover:bg-white border border-fresh-green/20"
                  >
                    View All Products
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <Apple className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                  Fresh products coming soon
                </h3>
                <p className="text-gray-600 mb-6">
                  Local vendors are preparing their seasonal offerings
                </p>
                <Button 
                  onClick={handleLogin}
                  className="bg-white text-fresh-green hover:bg-gray-100"
                >
                  Sign In to Explore
                </Button>
              </div>
            )}
          </div>

          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-fruit-orange hover:bg-fruit-orange/90 text-white px-8 py-4 text-lg shadow-xl"
          >
            Get Started Today
          </Button>
        </div>

        {/* Cart Preview Section - Shows current cart items */}
        {(() => {
          const userCartItems = user && Array.isArray(cartItems) ? cartItems : [];
          const guestCartItems = !user && Array.isArray(localCart) ? localCart : [];
          const shouldShowCart = (userCartItems.length > 0) || (guestCartItems.length > 0);
          console.log('Cart Preview Check - User:', !!user, 'User cart:', userCartItems.length, 'Guest cart:', guestCartItems.length, 'Should show:', shouldShowCart);
          return shouldShowCart;
        })() && (
          <div className="mb-16 relative z-10">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 text-center mb-8">
              Your Shopping Cart
            </h2>
            <div className="text-center text-sm text-gray-600 dark:text-gray-300 mb-4">
              DEBUG: Cart section is rendering - Items: {(() => {
                const items = user && Array.isArray(cartItems) ? cartItems : (!user && Array.isArray(localCart) ? localCart : []);
                return items.length;
              })()}
            </div>
            <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-600 shadow-xl rounded-lg p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {(() => {
                  const itemsToRender = user && Array.isArray(cartItems) ? cartItems : (!user && Array.isArray(localCart) ? localCart : []);
                  console.log('Cart Preview - Items to render:', itemsToRender);
                  console.log('Cart Preview - Items count:', itemsToRender.length);
                  return itemsToRender;
                })().map((item: any, index: number) => {
                  // For local cart items, find the full product details from products array
                  let fullProduct;
                  if (user) {
                    // Server cart item - has product relation
                    fullProduct = item.product || item;
                  } else {
                    // Local cart item - find product details from products array
                    fullProduct = Array.isArray(products) 
                      ? products.find((p: any) => p.id === item.id) 
                      : null;
                    
                    // Fallback to local cart item data if product not found
                    if (!fullProduct) {
                      fullProduct = {
                        id: item.id,
                        name: item.name,
                        price: item.price,
                        unit: 'per lb',
                        imageUrl: null
                      };
                    }
                  }
                  
                  console.log('Cart Preview - Rendering item:', item, 'Full product:', fullProduct);
                  console.log('Cart Preview - About to render card with key:', item.id || item.productId || `cart-item-${index}`);
                  
                  return (
                    <Card key={item.id || item.productId || `cart-item-${index}`} className="bg-white dark:bg-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-600">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center flex-shrink-0">
                            {fullProduct.imageUrl ? (
                              <img
                                src={fullProduct.imageUrl}
                                alt={fullProduct.name}
                                className="w-full h-full object-cover rounded-md"
                              />
                            ) : (
                              <Apple className="h-8 w-8 text-gray-500" />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 dark:text-gray-100 truncate text-sm">
                              {fullProduct.name || 'Product'}
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              ${fullProduct.price || '0'} {fullProduct.unit || 'per lb'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Qty: {item.quantity || 1}
                            </p>
                            {fullProduct.vendor?.businessName && (
                              <p className="text-xs text-gray-400 dark:text-gray-500">
                                {fullProduct.vendor.businessName}
                              </p>
                            )}
                          </div>
                          
                          <div className="flex flex-col items-end">
                            <span className="font-bold text-fresh-green text-sm">
                              ${((parseFloat(fullProduct.price || '0')) * (item.quantity || 1)).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              {/* Cart Total */}
              <div className="border-t border-white/30 pt-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium text-gray-800 dark:text-gray-100">Total:</span>
                  <span className="text-xl font-bold text-fresh-green">
                    ${(() => {
                      const itemsForTotal = user && Array.isArray(cartItems) ? cartItems : (!user && Array.isArray(localCart) ? localCart : []);
                      return itemsForTotal.reduce((sum: number, item: any) => {
                        let fullProduct;
                        if (user) {
                          fullProduct = item.product || item;
                        } else {
                          fullProduct = Array.isArray(products) 
                            ? products.find((p: any) => p.id === item.id) 
                            : null;
                          if (!fullProduct) {
                            fullProduct = {
                              id: item.id,
                              name: item.name,
                              price: item.price,
                              unit: 'lb',
                              imageUrl: null
                            };
                          }
                        }
                        const price = parseFloat(fullProduct?.price || '0');
                        return sum + (price * (item.quantity || 1));
                      }, 0).toFixed(2);
                    })()}
                  </span>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  onClick={() => {
                    if (user) {
                      // Already signed in, proceed to checkout page
                      window.location.href = "/checkout";
                    } else {
                      // Sign in required for checkout - redirect to OAuth
                      setShouldOpenAfterLogin(true);
                      window.location.href = "/api/login";
                    }
                  }}
                  className="bg-fresh-green hover:bg-deep-green text-white px-6 py-3 text-lg"
                  size="lg"
                >
                  Proceed to Checkout
                </Button>
                
                <Button 
                  onClick={openCart}
                  variant="outline"
                  className="border-fresh-green text-fresh-green hover:bg-fresh-green hover:text-white px-6 py-3 text-lg"
                  size="lg"
                >
                  Continue Shopping
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-16">
          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300 cursor-pointer" onClick={handleLogin}>
            <CardHeader>
              <MapPin className="h-12 w-12 text-fruit-yellow mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Find Local Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Discover fruit growers and vendors near you with our location-based search.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300 cursor-pointer" onClick={handleLogin}>
            <CardHeader>
              <ShoppingCart className="h-12 w-12 text-fruit-orange mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Easy Ordering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Browse fresh produce and place orders with simple pickup or delivery options.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300 cursor-pointer" onClick={handleLogin}>
            <CardHeader>
              <Users className="h-12 w-12 text-fruit-purple mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Plan group orders with family, office, or community teams for bulk savings.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300 cursor-pointer" onClick={handleLogin}>
            <CardHeader>
              <Apple className="h-12 w-12 text-fruit-red mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Fresh Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Support local agriculture and enjoy the freshest seasonal fruits available.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Ready to taste the difference?
          </h2>
          <p className="text-lg text-gray-700 mb-8">
            Join thousands of satisfied customers supporting local growers.
          </p>
          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-white text-fresh-green hover:bg-gray-100 px-8 py-4 text-lg shadow-xl"
          >
            Start Shopping Now
          </Button>
        </div>
      </main>
    </div>
  );
}
