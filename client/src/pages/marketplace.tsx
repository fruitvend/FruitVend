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

  // Fetch search results if we have search parameters
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["/api/products", { q: searchQuery, location, radius, categoryId }],
    enabled: !!(searchQuery || location || categoryId), // Fetch if we have any search criteria
  });

  const hasSearchParams = !!(searchQuery || location || categoryId);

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

            {isSearching ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
                <p className="text-gray-600 mt-4">Searching products...</p>
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {searchResults.map((product: any) => (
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
            ) : hasSearchParams ? (
              <div className="text-center py-12">
                <p className="text-gray-600 text-lg">No products found matching your criteria.</p>
                <p className="text-gray-500 text-sm mt-2">Try adjusting your search terms, location, or category selection.</p>
              </div>
            ) : null}
          </div>
        </section>
      )}
      
      {/* Show other sections only if no search results */}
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
