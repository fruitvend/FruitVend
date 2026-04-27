import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";

interface LocationPrediction {
  description: string;
  place_id: string;
  lat?: number;
  lng?: number;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export default function HeroSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [radius, setRadius] = useState("10");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  // Autocomplete state
  const [predictions, setPredictions] = useState<LocationPrediction[]>([]);
  const [selectedLatLng, setSelectedLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Pre-fill location from user's saved profile location
  useEffect(() => {
    if (user?.location && !locationInput) {
      const city = user.location.split(',')[0].trim();
      setLocationInput(city);
    }
  }, [user?.location]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced autocomplete fetch
  const fetchPredictions = (input: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (input.length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setIsLoadingPredictions(true);
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input)}&format=json&addressdetails=1&limit=5&accept-language=en`,
          { headers: { 'User-Agent': 'FruitVend/1.0 (fruitvend123@gmail.com)', 'Accept': 'application/json' } }
        );
        if (geoRes.ok) {
          const data = await geoRes.json();
          const preds: LocationPrediction[] = data.slice(0, 5).map((item: any) => {
            const addr = item.address || {};
            const mainText = addr.city || addr.town || addr.village || addr.municipality || addr.county || item.name || item.display_name.split(',')[0].trim();
            const state = addr.state || '';
            const country = addr.country || '';
            const secondary = [state, country].filter(Boolean).join(', ');
            return {
              description: item.display_name,
              place_id: String(item.place_id),
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              structured_formatting: { main_text: mainText, secondary_text: secondary },
            };
          });
          setPredictions(preds);
          setShowDropdown(preds.length > 0);
        }
      } catch (e) {
        console.warn('Autocomplete fetch failed:', e);
      } finally {
        setIsLoadingPredictions(false);
      }
    }, 300);
  };

  const handleLocationChange = (value: string) => {
    setLocationInput(value);
    setSelectedLatLng(null); // Clear saved lat/lng when user types
    fetchPredictions(value);
  };

  const handleSelectPrediction = (pred: LocationPrediction) => {
    setLocationInput(pred.structured_formatting.main_text);
    if (pred.lat !== undefined && pred.lng !== undefined) {
      setSelectedLatLng({ lat: pred.lat, lng: pred.lng });
    }
    setPredictions([]);
    setShowDropdown(false);
  };

  const handleSearch = () => {
    if (!searchQuery.trim() && !locationInput.trim()) {
      setLocation("/all-categories");
      return;
    }

    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (locationInput.trim()) params.set('location', locationInput.trim());
    if (selectedLatLng) {
      params.set('lat', String(selectedLatLng.lat));
      params.set('lng', String(selectedLatLng.lng));
    }
    if (radius) params.set('radius', radius);

    setLocation(`/marketplace?${params.toString()}`);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setShowDropdown(false);
      handleSearch();
    }
    if (e.key === 'Escape') {
      setShowDropdown(false);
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

                {/* Location with autocomplete */}
                <div className="relative" ref={dropdownRef}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location
                  </label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="City or town..."
                      value={locationInput}
                      onChange={(e) => handleLocationChange(e.target.value)}
                      onKeyDown={handleKeyPress}
                      onFocus={() => predictions.length > 0 && setShowDropdown(true)}
                      className="focus:ring-2 focus:ring-fresh-green focus:border-transparent pr-8"
                      autoComplete="off"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">
                      {isLoadingPredictions
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <MapPin className="h-4 w-4" />
                      }
                    </div>
                    {showDropdown && predictions.length > 0 && (
                      <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                        {predictions.map((pred) => (
                          <button
                            key={pred.place_id}
                            type="button"
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                            onMouseDown={() => handleSelectPrediction(pred)}
                          >
                            <div className="font-medium text-gray-900 text-sm">
                              {pred.structured_formatting.main_text}
                            </div>
                            {pred.structured_formatting.secondary_text && (
                              <div className="text-xs text-gray-500 mt-0.5">
                                {pred.structured_formatting.secondary_text}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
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
