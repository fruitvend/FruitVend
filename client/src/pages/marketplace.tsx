import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import FeaturedCategories from "@/components/featured-categories";
import MapAndVendors from "@/components/map-vendors";
import FeaturedProducts from "@/components/featured-products";
import Footer from "@/components/footer";
import LiveChat from "@/components/live-chat";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Store, Search, ShoppingCart, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Marketplace() {
  const [tempSearchQuery, setTempSearchQuery] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Use global cart hooks
  const { addToLocalCart, getCartCount } = useLocalCart();
  const { openCart } = useGlobalCart();
  
  // Get URL parameters directly from current URL on each render
  const urlParams = new URLSearchParams(window.location.search);
  const searchQuery = urlParams.get('q') || '';
  const location = urlParams.get('location') || '';
  const radius = urlParams.get('radius') || '';
  const categoryId = urlParams.get('categoryId') || '';
  
  // Update search input when URL query changes
  useEffect(() => {
    if (searchQuery && searchQuery !== tempSearchQuery) {
      setTempSearchQuery(searchQuery);
    }
  }, [searchQuery]);

  const hasSearchParams = !!(searchQuery || location || categoryId);

  // Fetch all products when no search parameters, or search results when we have parameters
  const { data: products, isLoading } = useQuery({
    queryKey: ["/api/products", searchQuery, location, radius, categoryId, { excludeOwnProducts: true }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.set('q', searchQuery);
      if (location) params.set('location', location);
      if (radius) params.set('radius', radius);
      if (categoryId) params.set('categoryId', categoryId);
      params.set('excludeOwnProducts', 'true'); // Always exclude vendor's own products
      
      const url = `/api/products?${params.toString()}`;
      console.log('Frontend making request to:', url);
      console.log('Search params:', { searchQuery, location, radius, categoryId });
      
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      const data = await response.json();
      console.log('Frontend received data length:', Array.isArray(data) ? data.length : 'not array', data);
      return data;
    },
    enabled: hasSearchParams, // Only fetch when searching
  });

  // Always fetch all products for the general marketplace view when no search params
  const { data: allProducts, isLoading: allProductsLoading } = useQuery({
    queryKey: ["/api/products", { excludeOwnProducts: true }],
    queryFn: async () => {
      const response = await fetch('/api/products?excludeOwnProducts=true');
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      return response.json();
    },
    enabled: !hasSearchParams, // Only fetch when not searching
  });

  const searchResults = hasSearchParams ? products : allProducts;
  const currentIsLoading = hasSearchParams ? isLoading : allProductsLoading;

  // Fetch cart items to show item count and handle welcome message
  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
  });

  const cartItemsCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;

  // Show cart welcome message for logged-in users with items (only once per session)
  useEffect(() => {
    const hasShownWelcome = sessionStorage.getItem('cartWelcomeShown');
    if (cartItemsCount > 0 && !hasShownWelcome) {
      setTimeout(() => {
        toast({
          title: "Welcome back!",
          description: `You have ${cartItemsCount} item${cartItemsCount > 1 ? 's' : ''} in your cart. Click the cart icon to review or checkout.`,
        });
        sessionStorage.setItem('cartWelcomeShown', 'true');
        // Auto-open cart for 3 seconds to show items
        openCart();
        setTimeout(() => {
          // Cart will auto-close by user action
        }, 3000);
      }, 1500);
    }
  }, [cartItemsCount, toast, openCart]);

  const handleQuickSearch = () => {
    if (!tempSearchQuery.trim()) return;
    
    const params = new URLSearchParams();
    params.set('q', tempSearchQuery.trim());
    window.location.href = `/marketplace?${params.toString()}`;
  };

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      return apiRequest('POST', '/api/cart', { productId, quantity });
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: "Product has been added to your cart successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add product to cart",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = (productId: string) => {
    addToCartMutation.mutate({ productId });
  };

  const handleVendorClick = (vendorId: string) => {
    window.location.href = `/vendor/${vendorId}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Search Results Section or All Products */}
      {(hasSearchParams || !hasSearchParams) && (
        <section className="py-8 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {hasSearchParams 
                  ? (categoryId ? 'Products & Vendors' : 'Search Results')
                  : 'All Products'
                }
              </h1>
              {hasSearchParams && (
                <>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {searchQuery && (
                      <Badge variant="secondary" className="text-sm">
                        Query: {searchQuery}
                      </Badge>
                    )}
                    {location && (
                      <Badge variant="secondary" className="text-sm">
                        Location: {location}
                      </Badge>
                    )}
                    {radius && (
                      <Badge variant="secondary" className="text-sm">
                        Radius: {radius} miles
                      </Badge>
                    )}
                    {categoryId && (
                      <Badge variant="secondary" className="text-sm">
                        Category Filter Applied
                      </Badge>
                    )}
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      window.location.href = '/marketplace';
                    }}
                  >
                    Clear Search
                  </Button>
                </>
              )}
              {/* Always show search input */}
              <div className="mb-6">
                <div className="max-w-2xl">
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Input
                        type="text"
                        placeholder={hasSearchParams ? "Search for products..." : "Browse all available products from local vendors"}
                        value={tempSearchQuery}
                        onChange={(e) => setTempSearchQuery(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleQuickSearch();
                          }
                        }}
                        className="focus:ring-2 focus:ring-fresh-green focus:border-transparent pr-10"
                      />
                      {tempSearchQuery && (
                        <button
                          onClick={() => setTempSearchQuery('')}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          ×
                        </button>
                      )}
                    </div>
                    <Button 
                      onClick={handleQuickSearch}
                      className="bg-fresh-green hover:bg-deep-green text-white px-6"
                      disabled={!tempSearchQuery.trim()}
                    >
                      <Search className="h-4 w-4 mr-2" />
                      Search
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Show vendors when filtering by category */}
            {categoryId && hasSearchParams && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Vendors in this Category</h2>
                {currentIsLoading ? (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-fresh-green"></div>
                    <p className="text-gray-600 mt-2">Loading vendors...</p>
                  </div>
                ) : searchResults && Array.isArray(searchResults) && searchResults.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {Array.from(new Map(searchResults.map((item: any) => [item.vendors?.id || item.vendorId, item.vendors || item])).values()).map((vendor: any) => (
                      <Card 
                        key={vendor.id} 
                        className="hover:shadow-lg transition-shadow cursor-pointer"
                        onClick={() => handleVendorClick(vendor.id)}
                      >
                        <CardContent className="p-6">
                          <div className="flex items-start space-x-4">
                            <div className="flex-shrink-0">
                              <div className="w-16 h-16 bg-fresh-green rounded-full flex items-center justify-center text-white text-xl font-bold">
                                {vendor.businessName.charAt(0).toUpperCase()}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold text-gray-900 truncate">{vendor.businessName}</h3>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{vendor.description}</p>
                              <div className="flex items-center text-sm text-gray-500 mt-2">
                                <Store className="h-4 w-4 mr-1" />
                                <span>{vendor.address}</span>
                              </div>
                              <div className="flex flex-wrap gap-2 mt-3">
                                {vendor.deliveryAvailable && (
                                  <Badge variant="outline" className="text-xs">Delivery</Badge>
                                )}
                                {vendor.pickupAvailable && (
                                  <Badge variant="outline" className="text-xs">Pickup</Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : null}
              </div>
            )}

            {/* Show search results when user performs a search */}
            {hasSearchParams && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  {categoryId ? 'Products in this Category' : 'Products'}
                </h2>
                {currentIsLoading ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
                    <p className="text-gray-600 mt-4">Searching products...</p>
                  </div>
                ) : searchResults && Array.isArray(searchResults) && searchResults.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {(searchResults || []).map((item: any) => {
                      // Handle both old flat structure and new nested structure
                      const product = item.products || item;
                      return (
                      <Card key={product.id} className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <div className="aspect-square bg-gray-100 rounded-lg mb-4 flex items-center justify-center">
                            {product.imageUrl ? (
                              <img 
                                src={product.imageUrl} 
                                alt={product.name}
                                className="w-full h-full object-cover rounded-lg"
                              />
                            ) : (
                              <div className="text-gray-400 text-center">
                                <div className="text-2xl mb-2">📦</div>
                                <div className="text-xs">No image</div>
                              </div>
                            )}
                          </div>
                          <h3 className="font-semibold text-lg mb-2">{product.name}</h3>
                          <p className="text-gray-600 text-sm mb-2 line-clamp-2">{product.description}</p>
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-lg font-bold text-fresh-green">
                              ${product.price} {product.unit && `/ ${product.unit}`}
                            </span>
                            {(item.categories || product.category) && (
                              <Badge variant="outline">{(item.categories || product.category).name}</Badge>
                            )}
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-xs text-gray-500">
                              {(item.vendors || product.vendor) && (
                                <span className="flex items-center">
                                  <Store className="h-3 w-3 mr-1" />
                                  {(item.vendors || product.vendor).businessName}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-1">
                              {product.isOrganic && (
                                <Badge variant="secondary" className="text-xs">Organic</Badge>
                              )}
                              {product.isInSeason && (
                                <Badge variant="secondary" className="text-xs">In Season</Badge>
                              )}
                            </div>
                          </div>
                          {/* Add to Cart Button */}
                          <Button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(product.id);
                            }}
                            disabled={addToCartMutation.isPending}
                            className="w-full bg-fresh-green hover:bg-deep-green text-white"
                          >
                            <ShoppingCart className="h-4 w-4 mr-2" />
                            {addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}
                          </Button>
                        </CardContent>
                      </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-gray-600 text-lg">
                      No products found matching your search criteria.
                    </p>
                    <p className="text-gray-500 text-sm mt-2">
                      Try adjusting your search terms or browse our categories below.
                    </p>
                  </div>
                )}
              </>
            )}

          </div>
        </section>
      )}
      {/* Shop by Category Section - Always Show */}
      <FeaturedCategories />
      
      <Footer />
      
      {/* Cart managed globally by CartProvider */}
      
      <LiveChat recipientType="support" />
    </div>
  );
}
