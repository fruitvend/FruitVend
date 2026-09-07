import { useParams, Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Star, Truck, ArrowLeft, ShoppingCart, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";

export default function VendorShop() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { addToLocalCart } = useLocalCart();
  const { openCart } = useGlobalCart();

  const { data: vendor, isLoading: vendorLoading } = useQuery<any>({
    queryKey: ["/api/vendors", id],
    queryFn: async () => {
      const res = await fetch(`/api/vendors/${id}`);
      if (!res.ok) throw new Error("Vendor not found");
      return res.json();
    },
    enabled: !!id,
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<any[]>({
    queryKey: ["/api/products/vendor", id],
    queryFn: async () => {
      const res = await fetch(`/api/products/vendor/${id}`);
      if (!res.ok) throw new Error("Failed to load products");
      return res.json();
    },
    enabled: !!id,
  });
  const isOwnVendor = Boolean(user && vendor?.userId === user.id);

  const addToCartMutation = useMutation({
    mutationFn: async (productId: string) => {
      const response = await apiRequest("POST", "/api/cart", { productId, quantity: 1 });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      openCart();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add to cart", variant: "destructive" });
    },
  });

  const handleAddToCart = (product: any) => {
    if (isOwnVendor) {
      toast({
        title: "Self-order unavailable",
        description: "You cannot order products from your own vendor account.",
        variant: "destructive",
      });
      return;
    }

    if (user) {
      addToCartMutation.mutate(product.productId || product.id);
    } else {
      addToLocalCart(product);
      openCart();
    }
  };

  if (vendorLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500">Loading vendor...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Vendor not found</h1>
          <Link href="/vendors">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Vendors
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      {/* Vendor Header */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href="/vendors">
            <button className="flex items-center text-gray-700 hover:text-gray-900 text-sm mb-6 transition-colors">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Vendors
            </button>
          </Link>
          <div className="flex items-start space-x-6">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
              <MapPin className="h-10 w-10 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">{vendor.businessName}</h1>
              <p className="text-gray-700 mt-1">{vendor.description || "Fresh local produce"}</p>
              <div className="flex flex-wrap items-center gap-4 mt-3">
                <div className="flex items-center text-gray-700 text-sm">
                  <Star className="h-4 w-4 text-fruit-yellow fill-current mr-1" />
                  <span>
                    {Number(vendor.reviewCount || 0) > 0
                      ? Number(vendor.rating || 0).toFixed(1)
                      : "New"}{" "}
                    ({vendor.reviewCount || 0} reviews)
                  </span>
                </div>
                {vendor.address && (
                  <div className="flex items-center text-gray-700 text-sm">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{vendor.address}</span>
                  </div>
                )}
                {vendor.deliveryAvailable && (
                  <Badge className="bg-white/20 text-gray-800 border-0">
                    <Truck className="h-3 w-3 mr-1" />
                    Delivery Available
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Products ({products.length})
          </h2>

          {productsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-64 bg-gray-200 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16">
              <Package className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No products yet</h3>
              <p className="text-gray-500">This vendor hasn't listed any products yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product: any) => (
                <Card key={product.productId || product.id} className="hover:shadow-lg transition-shadow overflow-hidden">
                  <div className="h-48 bg-gray-100 flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="h-16 w-16 text-gray-300" />
                    )}
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                    {product.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                    )}
                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <span className="text-lg font-bold text-fresh-green">
                          ${parseFloat(product.price).toFixed(2)}
                        </span>
                        {product.unit && (
                          <span className="text-xs text-gray-500 ml-1">{product.unit}</span>
                        )}
                      </div>
                      <Button
                        size="sm"
                        className="bg-fresh-green hover:bg-deep-green"
                        onClick={() => handleAddToCart(product)}
                        disabled={isOwnVendor || addToCartMutation.isPending}
                      >
                        <ShoppingCart className="h-4 w-4 mr-1" />
                        {isOwnVendor ? "Your Shop" : "Add"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
