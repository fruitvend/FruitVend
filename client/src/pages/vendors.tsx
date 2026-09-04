import { useState } from "react";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MapPin, Star, Clock, Truck, Search, X, ChevronRight } from "lucide-react";

export default function Vendors() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: vendors, isLoading } = useQuery({
    queryKey: ["/api/vendors"],
  });

  const filteredVendors = vendors
    ? vendors.filter((vendor: any) =>
        vendor.businessName?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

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
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Find Local Fruit Vendors
          </h1>
          <p className="text-xl text-gray-700 mb-8">
            Connect with trusted local growers and vendors in your area
          </p>

          {/* Search Bar */}
          <div className="max-w-lg mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search vendors by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 pr-10 h-12 text-base bg-white border-0 shadow-md rounded-xl focus:ring-2 focus:ring-white/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Vendors Grid */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Results count */}
          {searchQuery && (
            <p className="text-sm text-gray-500 mb-6">
              {filteredVendors.length === 0
                ? "No vendors found"
                : `${filteredVendors.length} vendor${filteredVendors.length !== 1 ? "s" : ""} found for "${searchQuery}"`}
            </p>
          )}

          {!vendors || vendors.length === 0 ? (
            <div className="text-center py-16">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                No vendors found
              </h2>
              <p className="text-gray-600">
                Be the first to register as a vendor in your area!
              </p>
            </div>
          ) : filteredVendors.length === 0 ? (
            <div className="text-center py-16">
              <Search className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                No vendors match "{searchQuery}"
              </h2>
              <p className="text-gray-600">
                Try a different name or clear the search to see all vendors.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredVendors.map((vendor: any) => (
                <Link key={vendor.id} href={`/vendor/${vendor.id}`}>
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="w-16 h-16 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                          <MapPin className="h-8 w-8 text-fresh-green" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-900 truncate group-hover:text-fresh-green transition-colors">
                              {vendor.businessName}
                            </h3>
                            <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-fresh-green transition-colors flex-shrink-0 ml-2" />
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {vendor.description || "Fresh local produce"}
                          </p>
                          <div className="flex items-center mt-2">
                            <Star className="h-4 w-4 text-fruit-yellow fill-current" />
                            <span className="text-sm text-gray-600 ml-1">
                              {Number(vendor.reviewCount || 0) > 0
                                ? Number(vendor.rating || 0).toFixed(1)
                                : "New"}{" "}
                              ({vendor.reviewCount || 0} reviews)
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1 flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {vendor.address}
                          </p>
                          <div className="flex items-center mt-2 space-x-4 text-xs text-gray-600">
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
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
