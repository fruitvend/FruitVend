import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Star, Clock, Truck } from "lucide-react";

export default function Vendors() {
  const { data: vendors, isLoading } = useQuery({
    queryKey: ["/api/vendors"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Loading vendors...</h1>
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-white mb-4">
            Find Local Fruit Vendors
          </h1>
          <p className="text-xl text-white font-medium">
            Connect with trusted local growers and vendors in your area
          </p>
        </div>
      </section>

      {/* Vendors Grid */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!vendors || vendors.length === 0 ? (
            <div className="text-center py-16">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                No vendors found
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Be the first to register as a vendor in your area!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {vendors.map((vendor: any) => (
                <Card key={vendor.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-16 h-16 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-8 w-8 text-fresh-green" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {vendor.businessName}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {vendor.description || "Fresh local produce"}
                        </p>
                        <div className="flex items-center mt-2">
                          <Star className="h-4 w-4 text-fruit-yellow fill-current" />
                          <span className="text-sm text-gray-600 dark:text-gray-400 ml-1">
                            {vendor.rating || "New"} ({vendor.reviewCount || 0} reviews)
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center">
                          <MapPin className="h-3 w-3 mr-1" />
                          {vendor.address}
                        </p>
                        <div className="flex items-center mt-2 space-x-4 text-xs text-gray-600 dark:text-gray-400">
                          <div className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            <span>Open today</span>
                          </div>
                          {vendor.deliveryAvailable && (
                            <div className="flex items-center">
                              <Truck className="h-3 w-3 mr-1" />
                              <span>Delivery</span>
                            </div>
                          )}
                        </div>
                      </div>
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
