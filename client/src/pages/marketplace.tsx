import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import FeaturedCategories from "@/components/featured-categories";
import MapAndVendors from "@/components/map-vendors";
import FeaturedProducts from "@/components/featured-products";
import Footer from "@/components/footer";
import CartSidebar from "@/components/cart-sidebar";
import LiveChat from "@/components/live-chat";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Store } from "lucide-react";

export default function Marketplace() {
  const [searchParams, setSearchParams] = useState<URLSearchParams | null>(null);

  useEffect(() => {
    // Parse URL search parameters
    const params = new URLSearchParams(window.location.search);
    setSearchParams(params);
  }, []);

  const searchQuery = searchParams?.get('q') || '';
  const location = searchParams?.get('location') || '';
  const radius = searchParams?.get('radius') || '';
  const categoryId = searchParams?.get('categoryId') || '';

  const hasSearchParams = !!(searchQuery || location || categoryId);

  // Fetch all products when no search parameters, or search results when we have parameters
  const { data: products, isLoading } = useQuery({
    queryKey: ["/api/products", { q: searchQuery, location, radius, categoryId }],
    enabled: hasSearchParams, // Only fetch when searching
  });

  // Also fetch all products for the general marketplace view
  const { data: allProducts, isLoading: allProductsLoading } = useQuery({
    queryKey: ["/api/products"],
    enabled: !hasSearchParams, // Only fetch when not searching
  });

  const searchResults = hasSearchParams ? products : allProducts;
  const currentIsLoading = hasSearchParams ? isLoading : allProductsLoading;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Show hero section only if no search results */}
      {!hasSearchParams && <HeroSection />}
      
      {/* Search Results Section */}
      {hasSearchParams && (
        <section className="py-8 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {categoryId ? 'Category Products' : 'Search Results'}
              </h1>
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
                  window.history.pushState({}, '', '/marketplace');
                  setSearchParams(null);
                }}
              >
                Clear Search
              </Button>
            </div>

            {currentIsLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
                <p className="text-gray-600 mt-4">{hasSearchParams ? 'Searching products...' : 'Loading products...'}</p>
              </div>
            ) : searchResults && Array.isArray(searchResults) && searchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {(Array.isArray(searchResults) ? searchResults : []).map((product: any) => (
                  <Card key={product.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-2">{product.name}</h3>
                      <p className="text-gray-600 text-sm mb-2">{product.description}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-fresh-green">
                          ${product.price}
                        </span>
                        <Badge variant="outline">{product.category?.name}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600 text-lg">
                  {hasSearchParams 
                    ? 'No products found matching your criteria.' 
                    : 'No products available at this time.'
                  }
                </p>
                <p className="text-gray-500 text-sm mt-2">
                  {hasSearchParams 
                    ? 'Try adjusting your search terms, location, or category selection.' 
                    : 'Check back soon for fresh products from local vendors.'
                  }
                </p>
              </div>
            )}
          </div>
        </section>
      )}
      
      {/* All Products Section - only show when no search parameters */}
      {!hasSearchParams && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">All Products</h2>
              <p className="text-gray-600">Browse all available products from local vendors</p>
            </div>
            
            {currentIsLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
                <p className="text-gray-600 mt-4">Loading all products...</p>
              </div>
            ) : searchResults && Array.isArray(searchResults) && searchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {searchResults.map((product: any) => (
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
                        {product.category && (
                          <Badge variant="outline">{product.category.name}</Badge>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-500">
                          {product.vendor && (
                            <span className="flex items-center">
                              <Store className="h-3 w-3 mr-1" />
                              {product.vendor.businessName}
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
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600 text-lg">No products available at this time.</p>
                <p className="text-gray-500 text-sm mt-2">Check back soon for fresh products from local vendors.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Show other sections only if no search parameters */}
      {!hasSearchParams && (
        <>
          <FeaturedCategories />
          <MapAndVendors />
          <FeaturedProducts />
        </>
      )}
      
      <Footer />
      <CartSidebar />
      <LiveChat recipientType="support" />
    </div>
  );
}
