import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Info } from "lucide-react";

interface CategoryInfoDialogProps {
  categoryName: string;
  categoryDescription?: string;
  examples: string[];
  children?: React.ReactNode;
}

const categoryExamples: { [key: string]: string[] } = {
  "Citrus Fruits": [
    "Oranges", "Lemons", "Limes", "Grapefruits", "Tangerines", "Mandarins", 
    "Blood oranges", "Meyer lemons", "Key limes", "Pomelos", "Yuzu", "Bergamot"
  ],
  "Stone Fruits": [
    "Peaches", "Nectarines", "Plums", "Apricots", "Cherries", "Prunes",
    "White peaches", "Yellow peaches", "Red plums", "Black plums", "Sweet cherries", "Sour cherries"
  ],
  "Berries & Grapes": [
    "Strawberries", "Blueberries", "Raspberries", "Blackberries", "Grapes", "Cranberries",
    "Gooseberries", "Elderberries", "Mulberries", "Boysenberries", "Huckleberries", "Red grapes", "Green grapes"
  ],
  "Tropical Fruits": [
    "Pineapples", "Mangoes", "Papayas", "Coconuts", "Passion fruit", "Dragon fruit",
    "Star fruit", "Rambutan", "Lychee", "Durian", "Jackfruit", "Guava", "Kiwi"
  ],
  "Tree Fruits": [
    "Apples", "Pears", "Pomegranates", "Figs", "Persimmons", "Quinces",
    "Gala apples", "Honeycrisp apples", "Granny Smith apples", "Red Delicious", "Bartlett pears", "Anjou pears"
  ],
  "Melons": [
    "Watermelons", "Cantaloupes", "Honeydew melons", "Casaba melons", "Crenshaw melons",
    "Sugar Baby watermelons", "Seedless watermelons", "Galia melons", "Charentais melons"
  ],
  "Bananas": [
    "Yellow bananas", "Green bananas", "Plantains", "Red bananas", "Baby bananas",
    "Cavendish bananas", "Lady Finger bananas", "Blue Java bananas", "Burro bananas"
  ],
  "Seasonal Fruits": [
    "Pumpkins", "Winter squash", "Summer squash", "Gourds", "Indian corn",
    "Acorn squash", "Butternut squash", "Delicata squash", "Spaghetti squash", "Kabocha squash"
  ],
  "Organic Produce": [
    "Certified organic fruits", "Pesticide-free vegetables", "Naturally grown produce",
    "Biodynamic fruits", "Organic heirloom varieties", "Chemical-free farming products"
  ],
  "Dried Fruits": [
    "Raisins", "Dates", "Figs", "Apricots", "Prunes", "Cranberries",
    "Banana chips", "Apple chips", "Mango strips", "Papaya pieces", "Pineapple rings"
  ],
  "Leafy Greens": [
    "Spinach", "Kale", "Lettuce", "Arugula", "Swiss chard", "Collard greens",
    "Romaine lettuce", "Iceberg lettuce", "Butter lettuce", "Mixed greens", "Baby spinach"
  ],
  "Root Vegetables": [
    "Carrots", "Potatoes", "Sweet potatoes", "Beets", "Radishes", "Turnips",
    "Baby carrots", "Purple potatoes", "Yukon Gold potatoes", "Red beets", "Golden beets"
  ],
  "Cruciferous": [
    "Broccoli", "Cauliflower", "Brussels sprouts", "Cabbage", "Bok choy", "Kohlrabi",
    "Purple cabbage", "Napa cabbage", "Baby bok choy", "Romanesco", "Broccolini"
  ],
  "Tomatoes & Peppers": [
    "Tomatoes", "Bell peppers", "Hot peppers", "Cherry tomatoes", "Roma tomatoes",
    "Heirloom tomatoes", "Green peppers", "Red peppers", "Yellow peppers", "Jalapeños", "Serrano peppers"
  ],
  "Legumes & Pods": [
    "Green beans", "Snap peas", "Snow peas", "Lima beans", "Edamame", "Okra",
    "French beans", "Wax beans", "Purple beans", "Sugar snap peas", "English peas"
  ]
};

export function CategoryInfoDialog({ categoryName, categoryDescription, examples, children }: CategoryInfoDialogProps) {
  const categoryExamplesList = categoryExamples[categoryName] || examples || [];

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children || (
          <Button variant="ghost" size="sm" className="h-auto p-1">
            <Info className="h-4 w-4 text-gray-500 hover:text-fresh-green" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{categoryName}</span>
            <Info className="h-5 w-5 text-fresh-green" />
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {categoryDescription && (
            <p className="text-gray-600">{categoryDescription}</p>
          )}
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">What's included in this category:</h4>
            <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
              {categoryExamplesList.map((example, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {example}
                </Badge>
              ))}
            </div>
          </div>
          
          {categoryExamplesList.length === 0 && (
            <p className="text-gray-500 text-sm">
              Examples for this category will be available soon.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}