import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, Search, Info } from "lucide-react";
import { useState } from "react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryInfoDialog } from "@/components/category-info-dialog";

// Helper function to convert hex color to Tailwind-compatible background
const getBackgroundFromColor = (hexColor: string) => {
  const colorMap: { [key: string]: string } = {
    // Original fruit categories
    '#FF8C00': 'from-orange-100 to-orange-200',  // Citrus
    '#FF6B6B': 'from-red-100 to-red-200',       // Stone Fruits
    '#8B5CF6': 'from-purple-100 to-purple-200', // Berries/Grapes
    '#F59E0B': 'from-yellow-100 to-yellow-200', // Tropical
    '#EF4444': 'from-red-100 to-red-200',       // Tree Fruits
    '#10B981': 'from-green-100 to-green-200',   // Melons
    '#FBBF24': 'from-yellow-100 to-yellow-200', // Bananas
    '#F97316': 'from-orange-100 to-orange-200', // Seasonal
    '#059669': 'from-emerald-100 to-emerald-200', // Organic
    '#92400E': 'from-amber-100 to-amber-200',   // Dried Fruits
    '#3B82F6': 'from-blue-100 to-blue-200',     // Juice Fruits
    // New vegetable and expanded categories
    '#16A34A': 'from-green-100 to-green-200',   // Leafy Greens
    '#EA580C': 'from-orange-100 to-orange-200', // Root Vegetables
    '#15803D': 'from-green-100 to-green-200',   // Cruciferous
    '#DC2626': 'from-red-100 to-red-200',       // Tomatoes & Peppers
    '#65A30D': 'from-green-100 to-green-200',   // Legumes & Pods
    '#A3A3A3': 'from-gray-100 to-gray-200',     // Mushrooms
    '#7C3AED': 'from-purple-100 to-purple-200', // Exotic Vegetables
    '#22C55E': 'from-green-100 to-green-200',   // Baby Vegetables
    '#84CC16': 'from-lime-100 to-lime-200',     // Microgreens
    '#0891B2': 'from-cyan-100 to-cyan-200',     // Pickled & Preserved
    '#EC4899': 'from-pink-100 to-pink-200',     // Flowers & Edibles
    '#7C2D12': 'from-red-100 to-red-200',       // Fruit Vegetables
    '#F3F4F6': 'from-gray-100 to-gray-200',     // Alliums
    '#0E7490': 'from-cyan-100 to-cyan-200',     // Sea Vegetables
    '#A855F7': 'from-purple-100 to-purple-200', // Heirloom Varieties
    '#78716C': 'from-stone-100 to-stone-200',   // Nuts & Seeds
    '#22D3EE': 'from-cyan-100 to-cyan-200',     // Prepared Produce
    '#0EA5E9': 'from-blue-100 to-blue-200',     // Local Specialties
  };
  return colorMap[hexColor] || 'from-gray-100 to-gray-200';
};

export default function AllCategories() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: categories, isLoading } = useQuery({
    queryKey: ["/api/categories", { withCount: true }],
    queryFn: () => fetch("/api/categories?withCount=true").then(res => res.json())
  });

  const filteredCategories = Array.isArray(categories) ? categories.filter((category: any) =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  const handleCategoryClick = (categoryId: string) => {
    // Navigate to marketplace page with category filter
    setLocation(`/marketplace?categoryId=${categoryId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-fresh-green/5 via-white to-orange-50/30">
      <Navigation />
      
      {/* Header */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-8 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="text-white hover:bg-white/20 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
          <div className="text-center">
            <h1 className="text-4xl font-bold text-black mb-3 drop-shadow-sm">
              All Categories
            </h1>
            <p className="text-xl text-black mb-4">
              Browse all {Array.isArray(categories) ? categories.length : 0} produce categories
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Search Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-2 border-green-100 focus:border-fresh-green shadow-sm"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
              <p className="text-gray-600 mt-4">Loading categories...</p>
            </div>
          ) : filteredCategories.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
                {filteredCategories.map((category: any) => {
                  const backgroundGradient = getBackgroundFromColor(category.color || '#059669');
                  
                  return (
                    <Card
                      key={category.id}
                      className="group cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-2 border-gray-100 hover:border-fresh-green/30 bg-white/80 backdrop-blur-sm"
                      onClick={() => handleCategoryClick(category.id)}
                    >
                      <CardContent className="p-4 text-center">
                        <div className="relative">
                          <div className={`bg-gradient-to-br ${backgroundGradient} rounded-2xl p-3 mb-3 group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                            <div className="text-2xl">
                              {category.icon || '🍎'}
                            </div>
                          </div>
                          <div className="absolute top-0 right-0">
                            <CategoryInfoDialog
                              categoryName={category.name}
                              categoryDescription={category.description}
                              examples={[]}
                            >
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 hover:bg-white/80"
                                onClick={(e) => {
                                  e.stopPropagation(); // Prevent triggering the category click
                                }}
                              >
                                <Info className="h-3 w-3 text-gray-400 hover:text-fresh-green" />
                              </Button>
                            </CategoryInfoDialog>
                          </div>
                        </div>
                        <h3 className="font-semibold text-gray-800 text-sm mb-1 leading-tight">
                          {category.name}
                        </h3>
                        <p className="text-xs text-fresh-green font-medium mb-2">
                          {category.productCount || 0} products
                        </p>
                        {category.description && (
                          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                            {category.description}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              {searchTerm && (
                <div className="text-center mt-8 bg-gradient-to-r from-fresh-green/10 to-orange-100/50 py-4 px-6 rounded-lg">
                  <p className="text-gray-700 font-medium">
                    Showing {filteredCategories.length} of {Array.isArray(categories) ? categories.length : 0} categories
                  </p>
                </div>
              )}
            </>
          ) : searchTerm ? (
            <div className="text-center py-12">
              <div className="bg-gradient-to-r from-gray-50 to-orange-50 rounded-lg p-8">
                <p className="text-gray-600 text-lg">No categories found matching "{searchTerm}"</p>
                <p className="text-gray-500 text-sm mt-2">Try a different search term</p>
              </div>
            </div>
          ) : categories && Array.isArray(categories) && categories.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gradient-to-r from-gray-50 to-orange-50 rounded-lg p-8">
                <p className="text-gray-600 text-lg">No categories available</p>
                <p className="text-gray-500 text-sm mt-2">Check back soon for fresh product categories from local vendors</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="bg-gradient-to-r from-gray-50 to-orange-50 rounded-lg p-8">
                <p className="text-gray-600 text-lg">Explore fresh fruits, vegetables, and specialty produce from local growers</p>
                <p className="text-gray-500 text-sm mt-2">Browse all available categories</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}