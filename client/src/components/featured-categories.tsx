import { useQuery } from "@tanstack/react-query";
import { Apple, Citrus, Grape, Banana, Leaf, MoreHorizontal } from "lucide-react";

const categoryIcons = {
  apples: Apple,
  citrus: Citrus,
  berries: Grape,
  tropical: Banana,
  seasonal: Leaf,
  other: MoreHorizontal,
};

const categoryColors = {
  apples: "from-fruit-red/10 to-fruit-red/20",
  citrus: "from-fruit-orange/10 to-fruit-orange/20",
  berries: "from-fruit-purple/10 to-fruit-purple/20",
  tropical: "from-fruit-yellow/10 to-fruit-yellow/20",
  seasonal: "from-fresh-green/10 to-fresh-green/20",
  other: "from-gray-400/10 to-gray-400/20",
};

const categoryTextColors = {
  apples: "text-fruit-red",
  citrus: "text-fruit-orange",
  berries: "text-fruit-purple",
  tropical: "text-fruit-yellow",
  seasonal: "text-fresh-green",
  other: "text-gray-400",
};

export default function FeaturedCategories() {
  const { data: categories, isLoading } = useQuery({
    queryKey: ["/api/categories"],
  });

  // Default categories if none exist
  const defaultCategories = [
    { id: "1", name: "Apples", icon: "apples", vendorCount: 0 },
    { id: "2", name: "Citrus", icon: "citrus", vendorCount: 0 },
    { id: "3", name: "Berries", icon: "berries", vendorCount: 0 },
    { id: "4", name: "Tropical", icon: "tropical", vendorCount: 0 },
    { id: "5", name: "Seasonal", icon: "seasonal", vendorCount: 0 },
    { id: "6", name: "More", icon: "other", vendorCount: 0 },
  ];

  const displayCategories = categories?.length > 0 ? categories : defaultCategories;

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
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {displayCategories.map((category: any) => {
              const iconKey = category.icon || category.name.toLowerCase();
              const IconComponent = categoryIcons[iconKey as keyof typeof categoryIcons] || Apple;
              const colorClass = categoryColors[iconKey as keyof typeof categoryColors] || categoryColors.other;
              const textColorClass = categoryTextColors[iconKey as keyof typeof categoryTextColors] || categoryTextColors.other;
              
              return (
                <div
                  key={category.id}
                  className="text-center group cursor-pointer"
                  onClick={() => handleCategoryClick(category.id)}
                >
                  <div className={`bg-gradient-to-br ${colorClass} rounded-2xl p-6 mb-3 group-hover:scale-105 transition-transform`}>
                    <IconComponent className={`h-8 w-8 ${textColorClass} mx-auto`} />
                  </div>
                  <h3 className="font-semibold text-gray-900">{category.name}</h3>
                  <p className="text-sm text-gray-500">
                    {category.vendorCount || 0} vendors
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
