import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

export default function HeroSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [radius, setRadius] = useState("10");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  // Pre-fill location from user's saved profile location
  useEffect(() => {
    if (user?.location && !locationInput) {
      // Extract city name (first part before comma) for cleaner display
      const city = user.location.split(',')[0].trim();
      setLocationInput(city);
    }
  }, [user?.location]);

  const handleSearch = () => {
    if (!searchQuery.trim() && !locationInput.trim()) {
      // If no search query or location, navigate to all categories
      setLocation("/all-categories");
      return;
    }

    // Build search params
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (locationInput.trim()) params.set('location', locationInput.trim());
    if (radius) params.set('radius', radius);

    // Navigate to marketplace with search parameters
    setLocation(`/marketplace?${params.toString()}`);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <section className="relative bg-gradient-to-r from-fresh-green to-deep-green py-16 lg:py-24">
      <div className="absolute inset-0 bg-black bg-opacity-20"></div>
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1542838132-92c53300491e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=800')"
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-fresh-green/80 to-deep-green/80"></div>
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl lg:text-6xl font-bold text-white mb-6">
            Fresh Fruits from 
            <span className="text-fruit-yellow block">Local Growers</span>
          </h1>
          <p className="text-xl text-green-100 mb-8 max-w-3xl mx-auto">
            Discover the freshest fruits from local growers and vendors in your area. 
            Support your community while enjoying the best seasonal produce.
          </p>
          
          {/* Search Bar */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    What are you looking for?
                  </label>
                  <Input
                    type="text"
                    placeholder="Apples, Oranges, Berries..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="focus:ring-2 focus:ring-fresh-green focus:border-transparent"
                  />
                </div>
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter your location"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="focus:ring-2 focus:ring-fresh-green focus:border-transparent"
                  />
                </div>
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Radius
                  </label>
                  <Select value={radius} onValueChange={setRadius}>
                    <SelectTrigger className="focus:ring-2 focus:ring-fresh-green focus:border-transparent">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 miles</SelectItem>
                      <SelectItem value="10">10 miles</SelectItem>
                      <SelectItem value="25">25 miles</SelectItem>
                      <SelectItem value="50">50 miles</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="relative flex items-end">
                  <Button 
                    onClick={handleSearch}
                    className="w-full bg-fresh-green hover:bg-deep-green text-white font-semibold py-3 px-6 h-11"
                    size="lg"
                  >
                    <Search className="h-4 w-4 mr-2" />
                    Search
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
