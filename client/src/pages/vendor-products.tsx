import { useState } from "react";
import { Link, useParams } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Package, ArrowLeft, Plus, Edit, Search, Filter } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function VendorProducts() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  
  // Get vendor data
  const { data: userVendor } = useQuery({
    queryKey: ["/api/vendors/by-user", user?.id],
    enabled: !!user?.id,
  });

  // Get vendor's products
  const { data: vendorProducts = [], isLoading } = useQuery({
    queryKey: ["/api/products/vendor", userVendor?.id],
    enabled: !!userVendor?.id,
  });

  // Filter products based on search query
  const filteredProducts = vendorProducts.filter((product: any) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Loading...</h1>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" asChild className="mb-4">
            <Link href="/vendor-dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                My Products
              </h1>
              <p className="text-gray-600">
                Manage your product inventory ({filteredProducts.length} products)
              </p>
            </div>
            
            <Link href="/add-product">
              <Button className="bg-fresh-green hover:bg-deep-green">
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </Link>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search products by name or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {searchQuery ? "No products found" : "No products yet"}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchQuery 
                  ? `No products match "${searchQuery}". Try adjusting your search.`
                  : "Start by adding your first fruit product to your inventory"
                }
              </p>
              {!searchQuery && (
                <Link href="/add-product">
                  <Button className="bg-fresh-green hover:bg-deep-green">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Product
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product: any) => (
              <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-square bg-gray-100 relative">
                  {product.imageUrl ? (
                    <img 
                      src={product.imageUrl.startsWith('/objects/') 
                        ? `/api${product.imageUrl}` 
                        : product.imageUrl
                      } 
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="h-16 w-16 text-gray-400" />
                    </div>
                  )}
                  
                  {/* Quick Actions */}
                  <div className="absolute top-2 right-2">
                    <Link href={`/edit-product/${product.id}`}>
                      <Button size="sm" variant="secondary" className="shadow-md">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <div className="mb-2">
                    <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2">{product.description}</p>
                  </div>
                  
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-lg font-bold text-fresh-green">
                      ${product.price}/{product.unit}
                    </span>
                    <Badge variant={product.stockQuantity > 0 ? "default" : "secondary"}>
                      {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
                    </Badge>
                  </div>
                  
                  {product.category && (
                    <div className="text-xs text-gray-500 mb-2">
                      Category: {product.category.name}
                    </div>
                  )}
                  
                  <div className="flex space-x-2">
                    <Link href={`/edit-product/${product.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      
      <Footer />
    </div>
  );
}