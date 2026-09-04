import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Star, Clock, Truck, ExpandIcon } from "lucide-react";

export default function MapAndVendors() {
  const { data: vendors, isLoading } = useQuery({
    queryKey: ["/api/vendors"],
  });

  const handleVendorSelect = (vendorId: string) => {
    console.log("Selected vendor:", vendorId);
    // TODO: Show vendor details or navigate to vendor page
  };

  const toggleMapView = () => {
    console.log("Toggle map view");
    // TODO: Implement full screen map
  };

  return (
    <section className="py-16 bg-gradient-to-l from-orange-50/50 via-white to-green-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Find Vendors Near You
          </h2>
          <p className="text-lg text-gray-600">
            Interactive map showing local fruit growers and vendors in your area
          </p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Map Placeholder */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <div className="h-96 bg-gradient-to-br from-fresh-green/20 to-deep-green/20 relative flex items-center justify-center">
                <div 
                  className="absolute inset-0 bg-cover bg-center opacity-30"
                  style={{
                    backgroundImage: "url('https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400')"
                  }}
                />
                <div className="relative text-center">
                  <MapPin className="h-12 w-12 text-fresh-green mx-auto mb-4" />
                  <p className="text-gray-600 font-medium">Interactive map will load here</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Showing vendors within 10 miles
                  </p>
                </div>
              </div>
              <CardContent className="p-4 border-t bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Showing {vendors?.length || 0} vendors nearby
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleMapView}
                    className="text-fresh-green hover:text-deep-green"
                  >
                    <ExpandIcon className="h-4 w-4 mr-1" />
                    Full Screen
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Vendor List */}
          <div className="space-y-4">
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-gray-600">Loading vendors...</p>
              </div>
            ) : !vendors || vendors.length === 0 ? (
              <div className="text-center py-8">
                <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No vendors found in your area</p>
                <p className="text-sm text-gray-500">Try expanding your search radius</p>
              </div>
            ) : (
              vendors.slice(0, 3).map((vendor: any) => (
                <Card
                  key={vendor.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleVendorSelect(vendor.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-12 h-12 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-6 w-6 text-fresh-green" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-gray-900 truncate">
                            {vendor.businessName}
                          </h3>
                          <span className="text-sm text-fresh-green font-medium ml-2">
                            2.3 mi
                          </span>
                        </div>
                        <div className="flex items-center mt-1">
                          <div className="flex text-fruit-yellow">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < Math.floor(vendor.rating || 0)
                                    ? "fill-current"
                                    : ""
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-sm text-gray-500 ml-1">
                            {Number(vendor.reviewCount || 0) > 0
                              ? `${Number(vendor.rating || 0).toFixed(1)} · `
                              : ""}
                            ({vendor.reviewCount || 0} reviews)
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {vendor.description || "Fresh local produce"}
                        </p>
                        <div className="flex items-center mt-2 text-xs text-gray-500">
                          <Clock className="h-3 w-3 mr-1" />
                          <span>Open until 6 PM</span>
                          <span className="mx-2">•</span>
                          <span className="text-fresh-green">
                            {vendor.deliveryAvailable ? "Delivery available" : "Pickup only"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
            
            {vendors && vendors.length > 3 && (
              <Button
                variant="ghost"
                className="w-full text-fresh-green hover:text-deep-green"
                onClick={() => console.log("Load more vendors")}
              >
                View All Vendors ({vendors.length})
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
