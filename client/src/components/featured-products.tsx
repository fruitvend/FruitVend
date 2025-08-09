import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Truck, ShoppingCart, Store } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";

export default function FeaturedProducts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: products, isLoading } = useQuery({
    queryKey: ["/api/products", { featured: "true", excludeOwnProducts: true }],
    queryFn: async () => {
      const response = await fetch('/api/products?featured=true&excludeOwnProducts=true');
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      return response.json();
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async (productData: { productId: string; quantity: number }) => {
      await apiRequest("POST", "/api/cart", productData);
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: "Product added to your cart successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to add product to cart",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = (productId: string) => {
    addToCartMutation.mutate({
      productId,
      quantity: 1,
    });
  };

  const handleViewAllProducts = () => {
    console.log("Navigating to marketplace...");
    // Navigate to marketplace page to view all products
    setLocation("/marketplace");
  };

  const toggleWishlist = (productId: string) => {
    console.log("Toggle wishlist for product:", productId);
    // TODO: Implement wishlist functionality
  };

  return (
    <section className="py-16 bg-gradient-to-r from-green-50/30 via-white to-orange-50/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Fresh Picks This Week
            </h2>
            <p className="text-lg text-gray-600">
              Handpicked seasonal fruits from trusted local vendors
            </p>
          </div>
          <Button
            onClick={handleViewAllProducts}
            className="hidden md:block bg-fresh-green hover:bg-deep-green"
          >
            View All Products
          </Button>
        </div>
        
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Loading featured products...</p>
          </div>
        ) : !products || !Array.isArray(products) || products.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No products available
            </h3>
            <p className="text-gray-600">
              Check back soon for fresh products from local vendors
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(Array.isArray(products) ? products : []).slice(0, 6).map((product: any) => (
              <Card
                key={product.id}
                className="overflow-hidden group hover:shadow-lg transition-shadow"
              >
                <div className="relative overflow-hidden">
                  <div className="w-full h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="text-center">
                        <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">{product.name}</p>
                      </div>
                    )}
                  </div>
                  <div className="absolute top-2 left-2">
                    {product.isOrganic && (
                      <Badge className="bg-fresh-green text-white">
                        Organic
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 p-2 bg-white/80 hover:bg-white rounded-full"
                    onClick={() => toggleWishlist(product.id)}
                  >
                    <Heart className="h-4 w-4 text-gray-600 hover:text-fruit-red" />
                  </Button>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {product.name}
                    </h3>
                    <span className="text-lg font-bold text-fresh-green">
                      ${product.price}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    per {product.unit}
                  </p>
                  <p className="text-sm text-gray-500 mb-3">
                    {product.vendor?.businessName || "Local vendor"} • 2.3 mi away
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-500">
                      {product.vendor?.deliveryAvailable ? (
                        <>
                          <Truck className="h-3 w-3 mr-1" />
                          <span>Delivery</span>
                        </>
                      ) : (
                        <>
                          <Store className="h-3 w-3 mr-1" />
                          <span>Pickup only</span>
                        </>
                      )}
                    </div>
                    <Button
                      size="sm"
                      className="bg-fresh-green hover:bg-deep-green text-white"
                      onClick={() => handleAddToCart(product.id)}
                      disabled={addToCartMutation.isPending}
                    >
                      {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        <div className="mt-8 text-center md:hidden">
          <Button
            onClick={handleViewAllProducts}
            className="bg-fresh-green hover:bg-deep-green"
          >
            View All Products
          </Button>
        </div>
      </div>
    </section>
  );
}
