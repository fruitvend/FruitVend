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
      
      {/* Search Results Section or All Products */}
      {(hasSearchParams || !hasSearchParams) && (
        <section className="py-8 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {hasSearchParams 
                  ? (categoryId ? 'Category Products' : 'Search Results')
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
                      window.history.pushState({}, '', '/marketplace');
                      setSearchParams(null);
                    }}
                  >
                    Clear Search
                  </Button>
                </>
              )}
              {!hasSearchParams && (
                <p className="text-gray-600 mb-4">
                  Browse all available products from local vendors
                </p>
              )}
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
                    : 'Browse all available products from local vendors'
                  }
                </p>
                <p className="text-gray-500 text-sm mt-2">
                  {hasSearchParams 
                    ? 'Try adjusting your search terms, location, or category selection.' 
                    : 'Explore fresh fruits, vegetables, and specialty produce from local growers.'
                  }
                </p>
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
