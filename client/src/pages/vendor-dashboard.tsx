import { useEffect } from "react";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, DollarSign, Package, Star, Plus, Crown } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function VendorDashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  // Check if user is already a vendor
  const { data: userVendor } = useQuery({
    queryKey: ["/api/vendors/by-user", user?.id],
    enabled: !!user?.id,
  });

  // Handle unauthorized errors at page level
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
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
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-white mb-4">
              Vendor Dashboard
            </h1>
            <p className="text-xl text-green-100 mb-6">
              Manage your fruit business with our comprehensive vendor tools
            </p>
            {!userVendor && (
              <Link href="/vendor-registration">
                <Button 
                  size="lg"
                  className="bg-fruit-orange hover:bg-fruit-orange/90 text-white"
                >
                  Join as a Vendor
                </Button>
              </Link>
            )}
            {userVendor && (
              <div className="bg-white/20 backdrop-blur-sm rounded-lg px-6 py-3">
                <p className="text-white font-medium">
                  Welcome back, {(userVendor as any)?.businessName || 'Vendor'}!
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-fresh-green/10 rounded-lg">
                    <ShoppingCart className="h-6 w-6 text-fresh-green" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold text-gray-900">0</p>
                    <p className="text-sm text-gray-600">Total Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-fruit-yellow/10 rounded-lg">
                    <DollarSign className="h-6 w-6 text-fruit-yellow" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold text-gray-900">$0</p>
                    <p className="text-sm text-gray-600">Revenue</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-fruit-orange/10 rounded-lg">
                    <Package className="h-6 w-6 text-fruit-orange" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold text-gray-900">0</p>
                    <p className="text-sm text-gray-600">Products</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-fruit-purple/10 rounded-lg">
                    <Star className="h-6 w-6 text-fruit-purple" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold text-gray-900">-</p>
                    <p className="text-sm text-gray-600">Rating</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Subscription Status */}
          <Card className="mb-8 border-l-4 border-l-purple-500">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-purple-600" />
                  <CardTitle>Subscription Plan</CardTitle>
                </div>
                <Badge variant="outline" className="bg-gray-100">
                  Free Tier
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                Unlock premium features to grow your fruit business with advanced tools and priority placement.
              </p>
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="secondary">✓ Basic listings</Badge>
                <Badge variant="outline">⚡ Priority placement (Premium)</Badge>
                <Badge variant="outline">📊 Analytics dashboard (Premium)</Badge>
                <Badge variant="outline">📤 Bulk upload (Premium)</Badge>
              </div>
              <Link href="/subscription">
                <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                  <Crown className="h-4 w-4 mr-2" />
                  Upgrade to Premium
                </Button>
              </Link>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Inventory Management */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Inventory Management</CardTitle>
                  <Link href="/add-product">
                    <Button size="sm" className="bg-fresh-green hover:bg-deep-green">
                      <Plus className="h-4 w-4 mr-1" />
                      Add Product
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No products yet
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Start by adding your first fruit product to your inventory
                  </p>
                  <Link href="/add-product">
                    <Button className="bg-fresh-green hover:bg-deep-green">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Product
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Orders</CardTitle>
                  <Button variant="outline" size="sm">
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No orders yet
                  </h3>
                  <p className="text-gray-600">
                    Orders from customers will appear here
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
