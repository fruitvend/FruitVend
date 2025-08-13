import { useQuery } from "@tanstack/react-query";
import { CategoryInfoDialog } from "@/components/category-info-dialog";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";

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

export default function FeaturedCategories() {
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [, setLocation] = useLocation();
  
  // Debug effect to track selectedCategory changes
  useEffect(() => {
    if (selectedCategory) {
      console.log('=== SELECTED CATEGORY CHANGED ===');
      console.log('New selected category:', selectedCategory);
      console.log('This will trigger dialog to open');
    }
  }, [selectedCategory]);
  
  // Clear dialog when component unmounts (on navigation)
  useEffect(() => {
    return () => {
      console.log('=== FEATURED CATEGORIES UNMOUNTING - CLEARING DIALOG ===');
      setSelectedCategory(null);
    };
  }, []);
  const { data: categories, isLoading, error } = useQuery({
    queryKey: ["/api/categories", { withCount: true }],
    queryFn: () => fetch("/api/categories?withCount=true").then(res => res.json()),
    retry: 3,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000 // 10 minutes
  });

  // Show the first 12 categories, or all if there are fewer  
  const displayCategories = Array.isArray(categories) ? categories.slice(0, 12) : [];
  
  // Debug logging
  console.log('=== FEATURED CATEGORIES RENDER DEBUG ===');
  console.log('Categories loaded:', Array.isArray(categories) ? categories.length : 'none');
  console.log('Display categories:', displayCategories.length);
  console.log('Selected category:', selectedCategory?.name || 'none');



  const handleCategoryClick = (category: any) => {
    console.log('=== CATEGORY CLICK DEBUG ===');
    console.log('handleCategoryClick called with category:', category.name, category.id);
    console.log('Category object:', category);
    console.log('Stack trace:', new Error().stack);
    setSelectedCategory(category);
  };

  return (
    <section className="py-16 bg-gradient-to-r from-white via-green-50/30 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Shop by Category
          </h2>
          <p className="text-lg text-gray-600">
            Explore fresh fruits, vegetables, and specialty produce from local growers
          </p>
        </div>
        
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Loading categories...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-600">Error loading categories: {error.message}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-2 text-fresh-green hover:text-deep-green font-medium"
            >
              Try Again
            </button>
          </div>
        ) : displayCategories.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {displayCategories.map((category: any) => {
                const backgroundGradient = getBackgroundFromColor(category.color || '#059669');
                
                return (
                  <div
                    key={category.id}
                    className="text-center group cursor-pointer"
                    onClick={() => handleCategoryClick(category)}
                  >
                    <div className={`bg-gradient-to-br ${backgroundGradient} rounded-2xl p-4 mb-3 group-hover:scale-105 transition-transform shadow-sm border border-white/20`}>
                      <div className="text-3xl mb-2">
                        {category.icon || '🍎'}
                      </div>
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {category.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {category.productCount || 0} products
                    </p>
                  </div>
                );
              })}
            </div>
            
            {Array.isArray(categories) && categories.length > 12 && (
              <div className="text-center mt-8">
                <button
                  type="button"
                  className="text-fresh-green hover:text-deep-green font-medium text-sm bg-transparent border-none cursor-pointer"
                  onClick={(e) => {
                    console.log('=== VIEW ALL CATEGORIES CLICK DEBUG ===');
                    console.log('Event target:', e.target);
                    console.log('Event currentTarget:', e.currentTarget);
                    console.log('Event type:', e.type);
                    console.log('Preventing default and stopping propagation...');
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Clearing selected category before navigation...');
                    setSelectedCategory(null);
                    console.log('Navigating to /all-categories');
                    setLocation('/all-categories');
                    console.log('Navigation command sent');
                    return false;
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                  }}
                >
                  View All {categories.length} Categories →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-600">No categories available</p>
          </div>
        )}
        

      </div>
      
      {selectedCategory && (
        <CategoryInfoDialog
          categoryName={selectedCategory.name}
          categoryDescription={selectedCategory.description}
          productCount={selectedCategory.productCount || 0}
          categoryId={selectedCategory.id}
          categoryIcon={selectedCategory.icon}
          onClose={() => setSelectedCategory(null)}
        />
      )}
    </section>
  );
}
