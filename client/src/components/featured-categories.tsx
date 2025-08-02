import { useQuery } from "@tanstack/react-query";

// Helper function to convert hex color to Tailwind-compatible background
const getBackgroundFromColor = (hexColor: string) => {
  const colorMap: { [key: string]: string } = {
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
  };
  return colorMap[hexColor] || 'from-gray-100 to-gray-200';
};

export default function FeaturedCategories() {
  const { data: categories, isLoading } = useQuery({
    queryKey: ["/api/categories"],
  });

  // Show the first 8 categories, or all if there are fewer
  const displayCategories = categories?.slice(0, 8) || [];

  const handleCategoryClick = (categoryId: string) => {
    console.log("Selected category:", categoryId);
    // TODO: Navigate to category page or filter products
  };

  return (
    <section className="py-16 bg-gradient-to-r from-white via-green-50/30 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Shop by Category
          </h2>
          <p className="text-lg text-gray-600">
            Explore fresh, seasonal fruits from local growers
          </p>
        </div>
        
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Loading categories...</p>
          </div>
        ) : displayCategories.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {displayCategories.map((category: any) => {
              const backgroundGradient = getBackgroundFromColor(category.color || '#059669');
              
              return (
                <div
                  key={category.id}
                  className="text-center group cursor-pointer"
                  onClick={() => handleCategoryClick(category.id)}
                >
                  <div className={`bg-gradient-to-br ${backgroundGradient} rounded-2xl p-6 mb-3 group-hover:scale-105 transition-transform shadow-sm border border-white/20`}>
                    <div className="text-4xl mb-2">
                      {category.icon || '🍎'}
                    </div>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm">
                    {category.name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {category.vendorCount || 0} vendors
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-600">No categories available</p>
          </div>
        )}
      </div>
    </section>
  );
}
