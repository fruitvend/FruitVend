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
import { Store, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function Marketplace() {
  const [searchParams, setSearchParams] = useState<URLSearchParams | null>(null);
  const [tempSearchQuery, setTempSearchQuery] = useState<string>("");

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

  // Always fetch all products for the general marketplace view when no search params
  const { data: allProducts, isLoading: allProductsLoading } = useQuery({
    queryKey: ["/api/products"],
    enabled: !hasSearchParams, // Only fetch when not searching
  });

  const searchResults = hasSearchParams ? products : allProducts;
  const currentIsLoading = hasSearchParams ? isLoading : allProductsLoading;

  const handleQuickSearch = () => {
    if (!tempSearchQuery.trim()) return;
    
    const params = new URLSearchParams();
    params.set('q', tempSearchQuery.trim());
    window.history.pushState({}, '', `/marketplace?${params.toString()}`);
    setSearchParams(new URLSearchParams(params));
    setTempSearchQuery(''); // Clear the input after search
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
                <div className="mb-6">
                  <div className="max-w-2xl">
                    <div className="flex gap-3">
                      <div className="flex-1 relative">
                        <Input
                          type="text"
                          placeholder="Browse all available products from local vendors"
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
              )}
            </div>


          </div>
        </section>
      )}
      {/* Shop by Category Section - Always Show */}
      <FeaturedCategories />
      
      <Footer />
      <CartSidebar />
      <LiveChat recipientType="support" />
    </div>
  );
}
