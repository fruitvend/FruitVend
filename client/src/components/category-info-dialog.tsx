import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Package, MapPin, X } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

interface CategoryInfoDialogProps {
  categoryName: string;
  categoryDescription?: string;
  productCount: number;
  categoryId?: string;
  onClose: () => void;
}

const categoryData: { [key: string]: { 
  description: string;
  examples: string[];
  benefits: string[];
  icon: string;
}} = {
  "Citrus Fruits": {
    description: "Bright, vitamin-rich fruits packed with flavor and nutrients. Perfect for fresh eating, juicing, and cooking.",
    examples: ["Oranges", "Lemons", "Limes", "Grapefruits", "Tangerines", "Mandarins", "Blood oranges", "Meyer lemons"],
    benefits: ["High in Vitamin C", "Natural immune boosters", "Great for fresh juice", "Long shelf life"],
    icon: "🍊"
  },
  "Stone Fruits": {
    description: "Sweet, juicy fruits with a hard pit in the center. Best enjoyed during peak summer season.",
    examples: ["Peaches", "Nectarines", "Plums", "Apricots", "Cherries", "White peaches", "Yellow peaches", "Sweet cherries"],
    benefits: ["Rich in antioxidants", "High water content", "Natural sweetness", "Seasonal delicacy"],
    icon: "🍑"
  },
  "Berries & Grapes": {
    description: "Small, nutrient-dense fruits bursting with antioxidants and natural sweetness.",
    examples: ["Strawberries", "Blueberries", "Raspberries", "Blackberries", "Grapes", "Cranberries", "Gooseberries"],
    benefits: ["Superfood status", "High antioxidants", "Brain health support", "Heart healthy"],
    icon: "🍇"
  },
  "Tropical Fruits": {
    description: "Exotic fruits from warm climates offering unique flavors and tropical experiences.",
    examples: ["Pineapples", "Mangoes", "Papayas", "Coconuts", "Passion fruit", "Dragon fruit", "Star fruit", "Kiwi"],
    benefits: ["Exotic flavors", "Rich in enzymes", "Natural digestive aids", "Vitamin powerhouses"],
    icon: "🥭"
  },
  "Tree Fruits": {
    description: "Classic orchard fruits that are staples in healthy diets and perfect for year-round enjoyment.",
    examples: ["Apples", "Pears", "Pomegranates", "Figs", "Persimmons", "Gala apples", "Honeycrisp apples", "Bartlett pears"],
    benefits: ["High fiber content", "Good storage life", "Versatile cooking uses", "Classic nutrition"],
    icon: "🍎"
  },
  "Melons": {
    description: "Large, water-rich fruits perfect for hot weather refreshment and hydration.",
    examples: ["Watermelons", "Cantaloupes", "Honeydew melons", "Casaba melons", "Sugar Baby watermelons"],
    benefits: ["High water content", "Natural hydration", "Low calorie", "Summer cooling"],
    icon: "🍉"
  },
  "Bananas": {
    description: "Convenient, potassium-rich fruits that are perfect for snacking and natural energy.",
    examples: ["Yellow bananas", "Green bananas", "Plantains", "Red bananas", "Baby bananas", "Cavendish bananas"],
    benefits: ["Natural energy boost", "High potassium", "Convenient packaging", "Pre/post workout fuel"],
    icon: "🍌"
  },
  "Leafy Greens": {
    description: "Nutrient-dense vegetables that form the foundation of healthy eating and fresh salads.",
    examples: ["Spinach", "Kale", "Lettuce", "Arugula", "Swiss chard", "Romaine lettuce", "Mixed greens", "Baby spinach"],
    benefits: ["Nutrient dense", "Low calorie", "High iron content", "Versatile cooking"],
    icon: "🥬"
  },
  "Root Vegetables": {
    description: "Underground vegetables packed with nutrients and perfect for hearty, comforting meals.",
    examples: ["Carrots", "Potatoes", "Sweet potatoes", "Beets", "Radishes", "Baby carrots", "Purple potatoes"],
    benefits: ["Good storage vegetables", "High in fiber", "Versatile cooking", "Comfort food staples"],
    icon: "🥕"
  },
  "Tomatoes & Peppers": {
    description: "Versatile vegetables that add flavor, color, and nutrition to countless dishes.",
    examples: ["Tomatoes", "Bell peppers", "Hot peppers", "Cherry tomatoes", "Heirloom tomatoes", "Red peppers"],
    benefits: ["Rich in lycopene", "Adds flavor to dishes", "Colorful nutrition", "Cooking essentials"],
    icon: "🍅"
  }
};

export function CategoryInfoDialog({ categoryName, categoryDescription, productCount, categoryId, onClose }: CategoryInfoDialogProps) {
  const [location, setLocation] = useLocation();
  const categoryInfo = categoryData[categoryName] || {
    description: categoryDescription || `Explore our selection of ${categoryName.toLowerCase()} from local vendors.`,
    examples: [`Fresh ${categoryName.toLowerCase()}`, "Locally sourced", "Seasonal varieties"],
    benefits: ["Fresh produce", "Local sourcing", "Quality guaranteed", "Farm to table"],
    icon: "🌱"
  };

  // Get current search parameters from URL to preserve them
  const currentParams = new URLSearchParams(location.split('?')[1] || '');
  const currentLocationParam = currentParams.get('location');
  const currentRadius = currentParams.get('radius');

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold flex items-center gap-3">
              <span className="text-3xl">{categoryInfo.icon}</span>
              {categoryName}
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Description */}
          <div>
            <p className="text-gray-600 leading-relaxed">
              {categoryInfo.description}
            </p>
          </div>

          {/* Product Count & Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <Package className="h-6 w-6 text-green-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-green-700">{productCount}</div>
              <div className="text-sm text-green-600">Products Available</div>
            </div>
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <MapPin className="h-6 w-6 text-blue-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-blue-700">Local</div>
              <div className="text-sm text-blue-600">Vendors</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 text-center">
              <ShoppingCart className="h-6 w-6 text-orange-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-orange-700">Fresh</div>
              <div className="text-sm text-orange-600">Daily</div>
            </div>
          </div>

          {/* Benefits */}
          <div>
            <h3 className="font-semibold text-lg mb-3">Benefits & Features</h3>
            <div className="grid grid-cols-2 gap-2">
              {categoryInfo.benefits.map((benefit, index) => (
                <Badge key={index} variant="secondary" className="justify-start">
                  {benefit}
                </Badge>
              ))}
            </div>
          </div>

          {/* Examples */}
          <div>
            <h3 className="font-semibold text-lg mb-3">What You'll Find</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {categoryInfo.examples.map((example, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
                  {example}
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button 
              className="flex-1" 
              onClick={() => {
                console.log('Shop button clicked, categoryId:', categoryId);
                console.log('Current location param:', currentLocationParam, 'radius:', currentRadius);
                onClose();
                // Navigate to marketplace with category filter while preserving existing search parameters
                if (categoryId) {
                  const params = new URLSearchParams();
                  params.set('categoryId', categoryId);
                  
                  // Preserve existing location and radius parameters if they exist
                  if (currentLocationParam) {
                    params.set('location', currentLocationParam);
                  }
                  if (currentRadius) {
                    params.set('radius', currentRadius);
                  }
                  
                  const url = `/marketplace?${params.toString()}`;
                  console.log('Navigating to:', url);
                  setLocation(url);
                } else {
                  console.error('No categoryId provided to CategoryInfoDialog');
                }
              }}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Shop {categoryName}
            </Button>
            <Button 
              variant="outline" 
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}