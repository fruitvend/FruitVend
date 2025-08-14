import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Apple, Users, MapPin, ShoppingCart, AlertCircle, Heart, Truck, Store, Crown, Timer, Zap, Trophy, Shield, DollarSign } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useGlobalCart } from "@/hooks/useGlobalCart";

export default function Landing() {
  const [authError, setAuthError] = useState<string | null>(null);
  const [showVendorCount, setShowVendorCount] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch featured products for preview (publicly accessible)
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products"],
    retry: false,
  });

  // Get registration statistics for gamification banner
  const { data: registrationCheck, isLoading: registrationLoading } = useQuery<{
    isFreeRegistration: boolean;
    remainingFreeSlots: number;
    registrationFee: string;
    registrationNumber: number;
  }>({
    queryKey: ['/api/vendor-registration-check'],
    refetchInterval: 30000, // Refresh every 30 seconds for real-time countdown
  });

  // Fetch user and cart items  
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  const { data: cartItems = [], isLoading: cartLoading, refetch: refetchCart } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
    enabled: !!user && !userLoading,
    staleTime: 0, // Always refetch when component mounts
    gcTime: 0, // Don't cache the data (gcTime replaces cacheTime in v5)
  });

  // Refetch cart when user authentication state changes
  useEffect(() => {
    if (user && !userLoading) {
      refetchCart();
    }
  }, [user, userLoading, refetchCart]);

  // Use global cart hooks
  const { openCart, setShouldOpenAfterLogin } = useGlobalCart();

  // Calculate total cart items (server cart + local cart)
  const serverCartCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;
  
  // Get local cart count from localStorage for display purposes
  const getLocalCartCount = () => {
    try {
      const savedCart = localStorage.getItem('fruitvend_local_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        return Array.isArray(parsed) ? parsed.reduce((sum: any, item: any) => sum + (item.quantity || 1), 0) : 0;
      }
    } catch (e) {
      console.log('Error reading local cart count:', e);
    }
    return 0;
  };
  
  const cartItemsCount = user ? serverCartCount : getLocalCartCount();
  
  // Debug logging for cart count
  console.log('Landing Page Cart Debug:', {
    user: !!user,
    userLoading,
    cartItems,
    cartLoading,
    serverCartCount,
    localCartCount: getLocalCartCount(),
    finalCartItemsCount: cartItemsCount,
    cartItemsLength: Array.isArray(cartItems) ? cartItems.length : 'not array',
    cartItemsType: typeof cartItems,
    cartQueryEnabled: !!user && !userLoading
  });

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
    const authSuccess = urlParams.get('auth_success');
    
    console.log("=== LANDING PAGE URL CHECK ===");
    console.log("Current URL:", window.location.href);
    console.log("URL Params:", {
      error,
      details,
      authSuccess,
      allParams: Object.fromEntries(urlParams.entries())
    });
    console.log("Post-login action in localStorage:", localStorage.getItem('fruitvend_post_login_action'));
    console.log("User state:", { user: !!user, userLoading });
    
    // FALLBACK: Also check for post-login action even without auth_success parameter
    // This handles cases where the URL parameter might be missing but the user was authenticated
    const postLoginAction = localStorage.getItem('fruitvend_post_login_action');
    if (postLoginAction === 'vendor_registration' && !userLoading && user && !authSuccess) {
      console.log("=== FALLBACK: POST-LOGIN ACTION DETECTED WITHOUT URL PARAM ===");
      console.log("User is authenticated and has vendor registration intent, processing...");
      
      // Clear the post-login action flag first
      localStorage.removeItem('fruitvend_post_login_action');
      
      // Handle vendor registration logic immediately
      setTimeout(async () => {
        try {
          console.log('Fallback: Checking vendor status for user:', (user as any).id);
          
          const vendorResponse = await fetch(`/api/vendors/by-user/${(user as any).id}`);
          if (vendorResponse.ok) {
            const vendorData = await vendorResponse.json();
            if (vendorData && vendorData.id) {
              console.log('Fallback: User is already a vendor, redirecting to dashboard');
              window.location.href = '/vendor-dashboard';
              return;
            }
          }
          
          // User is not a vendor, proceed to registration
          console.log('Fallback: User is not a vendor, redirecting to registration');
          window.location.href = '/vendor-registration';
        } catch (error) {
          console.error('Fallback: Error checking vendor status:', error);
          window.location.href = '/vendor-registration';
        }
      }, 100);
      
      return;
    }
    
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
    
    // Check for successful authentication and vendor registration intent
    if (authSuccess === 'true') {
      console.log("=== AUTH SUCCESS DETECTED ON LANDING PAGE ===");
      const postLoginAction = localStorage.getItem('fruitvend_post_login_action');
      console.log('Auth success detected, checking post-login action:', postLoginAction);
      
      if (postLoginAction === 'vendor_registration') {
        console.log('=== POST-LOGIN VENDOR REGISTRATION ACTION DETECTED ===');
        
        // Clear the post-login action flag and URL parameter first
        localStorage.removeItem('fruitvend_post_login_action');
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
        
        console.log('Cleared localStorage and URL params, now checking vendor status...');
        
        // Check if user is already a vendor after successful authentication
        // We need to wait a moment for the user data to be available
        setTimeout(async () => {
          try {
            console.log('Fetching user data after authentication...');
            const userResponse = await fetch('/api/auth/user');
            console.log('User response status:', userResponse.status, userResponse.ok);
            
            if (userResponse.ok) {
              const userData = await userResponse.json();
              console.log('=== USER DATA RECEIVED ===');
              console.log('User ID:', userData.id);
              console.log('User email:', userData.email);
              console.log('Full user data:', userData);
              
              console.log('Now checking vendor status...');
              const vendorCheckUrl = `/api/vendors/by-user/${userData.id}`;
              console.log('Vendor check URL:', vendorCheckUrl);
              const vendorResponse = await fetch(vendorCheckUrl);
              console.log('Vendor response status:', vendorResponse.status, vendorResponse.ok);
              
              if (vendorResponse.ok) {
                const vendorData = await vendorResponse.json();
                console.log('=== VENDOR DATA RECEIVED ===');
                console.log('Vendor data:', vendorData);
                
                if (vendorData && vendorData.id) {
                  console.log('=== USER IS ALREADY A VENDOR - REDIRECTING TO DASHBOARD ===');
                  console.log('Vendor ID:', vendorData.id);
                  console.log('Business name:', vendorData.businessName);
                  console.log('Redirecting to /vendor-dashboard...');
                  window.location.href = '/vendor-dashboard';
                  return;
                } else {
                  console.log('=== VENDOR DATA IS EMPTY OR INVALID ===');
                  console.log('vendorData exists:', !!vendorData);
                  console.log('vendorData.id exists:', !!(vendorData && vendorData.id));
                }
              } else {
                console.log('=== VENDOR CHECK RESPONSE NOT OK ===');
                const responseText = await vendorResponse.text();
                console.log('Response text:', responseText);
              }
              
              // User is not a vendor, proceed to registration
              console.log('=== USER IS NOT A VENDOR - REDIRECTING TO REGISTRATION ===');
              console.log('Redirecting to /vendor-registration...');
              window.location.href = '/vendor-registration';
            } else {
              console.log('=== USER DATA FETCH FAILED ===');
              const responseText = await userResponse.text();
              console.log('User response text:', responseText);
              console.log('Falling back to vendor registration...');
              window.location.href = '/vendor-registration';
            }
          } catch (error) {
            console.error('=== ERROR IN POST-LOGIN VENDOR CHECK ===');
            console.error('Error details:', error);
            console.error('Stack trace:', error.stack);
            // Fallback to registration if there's an error
            console.log('Falling back to vendor registration due to error...');
            window.location.href = '/vendor-registration';
          }
        }, 1000); // Increased delay to ensure user data is fully loaded
        
        return;
      }
      
      // Clear the auth success parameter from URL for regular login
      console.log("=== CLEARING AUTH SUCCESS PARAM FOR REGULAR LOGIN ===");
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
    if (getLocalCartCount() > 0) {
      setShouldOpenAfterLogin(true);
    }
    
    try {
      window.location.href = "/api/login";
    } catch (error) {
      console.error("FruitVend: Error during login redirect:", error);
      setAuthError("Failed to start login process. Please try again.");
    }
  };

  const handleVendorSignup = async () => {
    // First click: show registration count
    if (!showVendorCount && registrationCheck) {
      setShowVendorCount(true);
      setTimeout(() => setShowVendorCount(false), 3000); // Reset after 3 seconds
      return;
    }

    console.log("=== VENDOR SIGNUP FLOW DEBUG START ===");
    console.log("FruitVend: Initiating vendor signup flow...");
    console.log("Current user state:", { user: !!user, userLoading, isAuthenticated: !!user });
    console.log("Current URL:", window.location.href);
    console.log("Current pathname:", window.location.pathname);
    
    // Clear any existing auth errors
    setAuthError(null);
    
    try {
      // If user is already authenticated, check if they're already a vendor
      if (user) {
        console.log("=== USER IS AUTHENTICATED - CHECKING VENDOR STATUS ===");
        console.log("User ID:", (user as any).id);
        console.log("User data:", user);
        
        try {
          const vendorCheckUrl = `/api/vendors/by-user/${(user as any).id}`;
          console.log("Fetching vendor data from:", vendorCheckUrl);
          const response = await fetch(vendorCheckUrl);
          console.log("Vendor check response status:", response.status);
          console.log("Vendor check response ok:", response.ok);
          
          if (response.ok) {
            const vendorData = await response.json();
            console.log("Vendor data received:", vendorData);
            if (vendorData && vendorData.id) {
              console.log("=== USER IS ALREADY A VENDOR - REDIRECTING TO DASHBOARD ===");
              console.log("Vendor ID:", vendorData.id);
              console.log("Business name:", vendorData.businessName);
              window.location.href = "/vendor-dashboard";
              return;
            }
          } else {
            console.log("Vendor check response not ok, response text:", await response.text());
          }
          
          // User is authenticated but not a vendor, go to registration
          console.log("=== USER IS AUTHENTICATED BUT NOT A VENDOR - REDIRECTING TO REGISTRATION ===");
          window.location.href = "/vendor-registration";
          return;
          
        } catch (vendorCheckError) {
          console.error("=== ERROR CHECKING VENDOR STATUS ===");
          console.error("Error details:", vendorCheckError);
          // If there's an error checking vendor status, proceed with registration
          console.log("Proceeding with registration due to error");
          window.location.href = "/vendor-registration";
          return;
        }
      }
      
      // User is not authenticated, set vendor registration intent and redirect to login
      console.log("=== USER NOT AUTHENTICATED - SETTING POST-LOGIN ACTION ===");
      localStorage.setItem('fruitvend_post_login_action', 'vendor_registration');
      console.log("Set localStorage item 'fruitvend_post_login_action' to 'vendor_registration'");
      console.log("Current localStorage state:", {
        postLoginAction: localStorage.getItem('fruitvend_post_login_action'),
        allItems: Object.keys(localStorage).reduce((acc, key) => {
          acc[key] = localStorage.getItem(key);
          return acc;
        }, {} as any)
      });
      
      // Redirect to Replit authentication
      console.log("=== REDIRECTING TO REPLIT AUTH ===");
      console.log("Redirect URL: /api/login");
      window.location.href = "/api/login";
    } catch (error) {
      console.error("=== VENDOR SIGNUP FLOW ERROR ===");
      console.error("Error details:", error);
      console.error("Stack trace:", (error as Error).stack);
      setAuthError("Failed to start vendor signup process. Please try again.");
    }
    console.log("=== VENDOR SIGNUP FLOW DEBUG END ===");
  };

  const handleAddToCart = (event: React.MouseEvent, productId: string) => {
    event.preventDefault();
    event.stopPropagation();
    
    console.log('Add to Cart clicked - Product ID:', productId);
    
    const product = Array.isArray(products) ? products.find((p: any) => p.id === productId) : null;
    if (!product) {
      console.error('Product not found for ID:', productId);
      return;
    }

    // Check if user is authenticated
    if (user) {
      console.log('Adding to server cart');
      // User is logged in, add to server cart
      addToCartMutation.mutate({ productId });
    } else {
      console.log('Adding to local cart via localStorage');
      // User not logged in, add directly to localStorage for the CartProvider to pick up
      try {
        const savedCart = localStorage.getItem('fruitvend_local_cart');
        let currentCart = [];
        
        if (savedCart) {
          currentCart = JSON.parse(savedCart);
          if (!Array.isArray(currentCart)) {
            currentCart = [];
          }
        }
        
        // Check if product already exists in cart
        const existingItemIndex = currentCart.findIndex((item: any) => item.id === productId);
        
        if (existingItemIndex >= 0) {
          // Update quantity
          currentCart[existingItemIndex].quantity += 1;
        } else {
          // Add new item
          currentCart.push({
            id: productId,
            name: product.name,
            price: product.price,
            quantity: 1
          });
        }
        
        // Save to localStorage
        localStorage.setItem('fruitvend_local_cart', JSON.stringify(currentCart));
        console.log('Updated local cart in localStorage:', currentCart);
        
        // Trigger a custom event to notify CartProvider of cart changes
        window.dispatchEvent(new CustomEvent('localCartUpdated'));
        
        toast({
          title: "Added to Cart",
          description: `${product.name} added to cart! Sign in to complete your purchase.`,
        });
        
      } catch (error) {
        console.error('Error adding to local cart:', error);
        toast({
          title: "Error",
          description: "Failed to add item to cart. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-fruit-yellow/20 via-white to-fruit-red/10">
      {/* Header with Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Apple className="h-8 w-8 text-fresh-green" />
              <span className="font-bold text-xl text-gray-900">FruitVend</span>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Cart Icon with Count and Checkout */}
              <div className="relative">
                <button
                  onClick={openCart}
                  className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <ShoppingCart className="h-6 w-6" />
                  {cartItemsCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs font-bold"
                    >
                      {cartItemsCount}
                    </Badge>
                  )}
                </button>

              </div>
              
              <Button 
                onClick={handleLogin}
                className="bg-fresh-green hover:bg-deep-green text-white"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        {/* Authentication Error Alert */}
        {authError && (
          <div className="w-full max-w-6xl mx-auto px-4 pt-6">
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {authError}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Gamified Vendor Registration Banner */}
        {!registrationLoading && registrationCheck && (
          <div className="w-full max-w-6xl mx-auto px-4 pt-6">
            <Card className={`mb-6 border-2 ${registrationCheck.isFreeRegistration ? 'border-fresh-green bg-gradient-to-r from-green-50 to-yellow-50' : 'border-blue-400 bg-gradient-to-r from-blue-50 to-purple-50'} shadow-xl`}>
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  {registrationCheck.isFreeRegistration ? (
                    <>
                      <div className="flex items-center justify-center space-x-2">
                        <Crown className="h-8 w-8 text-yellow-600" />
                        <h2 className="text-2xl font-bold text-gray-900">🎉 LIMITED TIME: FREE VENDOR REGISTRATION!</h2>
                        <Crown className="h-8 w-8 text-yellow-600" />
                      </div>
                      <div className="bg-green-50 border border-fresh-green/30 rounded-lg p-4">
                        <div className="flex items-center justify-center space-x-3 mb-3">
                          <Timer className="h-6 w-6 text-fresh-green" />
                          <span className="text-lg font-semibold text-gray-800">
                            Only {registrationCheck.remainingFreeSlots} FREE spots remaining out of 132!
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-4 mb-3">
                          <div 
                            className="bg-gradient-to-r from-fresh-green to-deep-green h-4 rounded-full transition-all duration-300"
                            style={{ width: `${((132 - registrationCheck.remainingFreeSlots) / 132) * 100}%` }}
                          ></div>
                        </div>
                        <p className="text-sm text-gray-700 mb-4">
                          You'll be vendor #{registrationCheck.registrationNumber} - Claim your spot before it's gone!
                        </p>
                        <Button 
                          onClick={handleVendorSignup}
                          className="bg-fresh-green hover:bg-deep-green text-white font-bold py-3 px-6 text-lg shadow-lg border-2 border-yellow-400 animate-pulse"
                        >
                          <div className="flex items-center space-x-2">
                            <Crown className="h-5 w-5 text-yellow-300" />
                            <span>Claim FREE Registration Now!</span>
                          </div>
                        </Button>
                      </div>
                      <div className="flex items-center justify-center space-x-2 text-green-700">
                        <Zap className="h-5 w-5" />
                        <span className="font-medium">No payment required - Register completely FREE!</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-center space-x-2">
                        <Trophy className="h-8 w-8 text-blue-600" />
                        <h2 className="text-2xl font-bold text-gray-900">Join Our Vendor Network</h2>
                      </div>
                      <div className="bg-blue-100 border border-blue-300 rounded-lg p-4">
                        <p className="text-lg font-semibold text-blue-800 mb-2">
                          Registration fee: ${registrationCheck.registrationFee}
                        </p>
                        <p className="text-sm text-blue-700 mb-4">
                          You'll be vendor #{registrationCheck.registrationNumber} (all 132 free spots taken)
                        </p>
                        <div className="w-full bg-blue-200 rounded-full h-4 mb-4">
                          <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-4 rounded-full w-full"></div>
                        </div>
                        <Button 
                          onClick={handleVendorSignup}
                          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 text-lg"
                        >
                          <div className="flex items-center space-x-2">
                            <DollarSign className="h-5 w-5" />
                            <span>Pay ${registrationCheck.registrationFee} & Register</span>
                          </div>
                        </Button>
                      </div>
                      <div className="flex items-center justify-center space-x-2 text-blue-700">
                        <Shield className="h-5 w-5" />
                        <span className="font-medium">Secure payment via Stripe</span>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Hero Section */}
        <div className="text-center py-20 px-4 relative z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/50 to-white pointer-events-none" />
          
          <div className="relative z-20 max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Fresh Fruits,
              <br />
              <span className="text-fresh-green">Local Vendors</span>
            </h1>
            <p className="text-xl text-gray-700 mb-8 leading-relaxed max-w-2xl mx-auto">
              Connect with your local fruit growers and discover the freshest seasonal produce. 
              Supporting your community has never been easier or more delicious.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                onClick={handleLogin}
                size="lg"
                className="bg-fresh-green hover:bg-deep-green text-white px-8 py-4 text-lg shadow-xl"
              >
                Start Shopping
              </Button>
              <Button 
                onClick={handleVendorSignup}
                variant="outline"
                size="lg"
                className={`border-fresh-green text-fresh-green hover:bg-fresh-green hover:text-white px-8 py-4 text-lg transition-all duration-300 ${showVendorCount ? 'animate-pulse border-yellow-400 bg-yellow-50' : ''}`}
              >
                {showVendorCount && registrationCheck ? (
                  <div className="flex items-center space-x-2">
                    <Crown className="h-5 w-5 text-yellow-600" />
                    <span className="font-bold text-yellow-700">
                      {registrationCheck.remainingFreeSlots} FREE spots left!
                    </span>
                  </div>
                ) : (
                  "Become a Vendor"
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Featured Products */}
        <div className="w-full max-w-6xl mx-auto mb-16 px-4 relative z-20">
          <h2 className="text-3xl font-bold text-gray-800 text-center mb-12">
            Featured Fresh Produce
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {!productsLoading && Array.isArray(products) && products.length > 0 ? (
              products.slice(0, 6).map((product: any) => (
                <Card key={product.id} className="bg-white/90 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-200 cursor-pointer group" onClick={(e) => handleAddToCart(e, product.id)}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <Apple className="h-8 w-8 text-gray-500" />
                        )}
                      </div>
                      <Button
                        onClick={(e) => handleAddToCart(e, product.id)}
                        size="sm"
                        className="bg-fresh-green hover:bg-deep-green text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Add to Cart
                      </Button>
                    </div>
                    
                    <h3 className="font-semibold text-lg text-gray-900 mb-2">
                      {product.name}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {product.description}
                    </p>
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold text-fresh-green">
                        ${product.price}
                      </span>
                      <span className="text-sm text-gray-500">
                        {product.unit || 'per lb'}
                      </span>
                    </div>
                    {product.vendor?.businessName && (
                      <p className="text-xs text-gray-400 mt-2">
                        {product.vendor.businessName}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 col-span-full">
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


        </div>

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
        <div className="text-center mt-16 mb-20">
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