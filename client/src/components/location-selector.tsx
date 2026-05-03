import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, X, Search, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface LocationSelectorProps {
  currentLocation?: string;
  onLocationUpdate?: (location: string) => void;
  className?: string;
  variant?: "button" | "inline";
}

interface GooglePlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export default function LocationSelector({ 
  currentLocation, 
  onLocationUpdate, 
  className = "",
  variant = "button"
}: LocationSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<GooglePlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Update location mutation
  const updateLocationMutation = useMutation({
    mutationFn: async (location: string) => {
      const response = await apiRequest('PATCH', '/api/auth/profile', { location });
      return response.json();
    },
    onSuccess: (updatedUser, location) => {
      // Force refresh user data with immediate refetch
      queryClient.setQueryData(['/api/auth/user'], updatedUser);
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      if (onLocationUpdate) {
        onLocationUpdate(location);
      }
      toast({
        title: "Location Updated",
        description: `Location set to: ${location}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed", 
        description: error.message || "Failed to update location. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch location predictions from Google Places API
  const fetchPredictions = async (input: string) => {
    if (!input.trim() || input.length < 2) {
      setPredictions([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/locations/autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input: input.trim() }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const newPredictions = data?.predictions || [];
      setPredictions(newPredictions);
    } catch (error) {
      console.error('Location autocomplete error:', error);
      toast({
        title: "Location Search Error",
        description: "Unable to fetch location suggestions. Please check your internet connection.",
        variant: "destructive",
      });
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounce the API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPredictions(query);
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const handleLocationSelect = (prediction: GooglePlacePrediction) => {
    const locationName = prediction.description;
    setQuery(locationName);
    setPredictions([]);
    setIsOpen(false);
    setShowDropdown(false);
    
    // Update the user's location and refresh the input display
    updateLocationMutation.mutate(locationName);
  };

  const handleOpen = () => {
    setIsOpen(true);
    setQuery(currentLocation || "");
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleClose = () => {
    setIsOpen(false);
    setQuery("");
    setPredictions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleClose();
      setShowDropdown(false);
    }
  };

  // Handle click outside for inline variant
  useEffect(() => {
    if (variant === "inline") {
      const handleClickOutside = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setShowDropdown(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [variant]);

  if (variant === "inline") {
    return (
      <div ref={containerRef} className={`relative ${className}`}>
        <div className="relative">
          <Input
            ref={inputRef}
            type="text"
            placeholder="Search location..."
            value={showDropdown ? query : (currentLocation || "Search location...")}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!showDropdown) setShowDropdown(true);
            }}
            onFocus={() => {
              setShowDropdown(true);
              setQuery(currentLocation || "");
            }}
            onBlur={() => {
              // Only close if focus didn't move to a dropdown item.
              // containerRef click-outside handler covers the real close.
              // We use a short delay only as a safety net for non-item focus losses.
              setTimeout(() => setShowDropdown(false), 200);
            }}
            onKeyDown={handleKeyDown}
            className="w-48 h-9 pl-8 pr-8 text-sm border-gray-200 focus:border-fresh-green"
            autoComplete="off"
          />
          <MapPin className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          {isLoading && (
            <Loader2 className="absolute right-2.5 top-1/2 transform -translate-y-1/2 h-3 w-3 animate-spin text-gray-400" />
          )}
        </div>

        {/* Predictions dropdown */}
        {showDropdown && predictions.length > 0 && (
          <Card className="absolute top-full left-0 right-0 mt-1 z-[200] max-h-60 overflow-y-auto shadow-lg border border-gray-200">
            <CardContent className="p-0">
              {predictions.map((prediction) => (
                <button
                  key={prediction.place_id}
                  // onMouseDown fires before onBlur — prevents the input blur from
                  // closing the dropdown before the selection is registered.
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus on input, skip blur entirely
                    handleLocationSelect(prediction);
                  }}
                  className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-4 w-4 mt-0.5 text-gray-400 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-gray-900 text-sm truncate">
                        {prediction.structured_formatting.main_text}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {prediction.structured_formatting.secondary_text}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className={`hidden md:flex items-center text-sm text-gray-600 hover:text-fresh-green ${className}`}
        onClick={handleOpen}
        disabled={updateLocationMutation.isPending}
      >
        <MapPin className="h-4 w-4 text-fresh-green mr-1" />
        <span>{currentLocation || "Set Location"}</span>
      </Button>

      {/* Enhanced Location Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-16 p-4">
          <Card className="w-full max-w-lg shadow-2xl">
            <CardContent className="p-0">
              {/* Header */}
              <div className="flex items-center justify-between p-6 pb-4 border-b">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Set Your Location</h3>
                  <p className="text-sm text-gray-500 mt-1">Find vendors and products near you</p>
                </div>
                <Button variant="ghost" size="sm" onClick={handleClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              {/* Search Input */}
              <div className="p-6 pb-4">
                <div className="relative">
                  <Input
                    ref={inputRef}
                    type="text"
                    placeholder="Type your city, state, or address..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="pl-12 pr-12 h-12 text-lg border-2 border-gray-200 focus:border-fresh-green rounded-lg"
                    autoComplete="off"
                  />
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  {isLoading && (
                    <Loader2 className="absolute right-4 top-1/2 transform -translate-y-1/2 h-5 w-5 animate-spin text-fresh-green" />
                  )}
                </div>
              </div>



              {/* Predictions list */}
              {predictions.length > 0 && (
                <div className="max-h-80 overflow-y-auto">
                  {predictions.map((prediction, index) => (
                    <button
                      key={prediction.place_id}
                      onClick={() => handleLocationSelect(prediction)}
                      className="w-full text-left p-4 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-all duration-200 hover:bg-fresh-green/5"
                      disabled={updateLocationMutation.isPending}
                    >
                      <div className="flex items-start space-x-4">
                        <div className="p-2 bg-fresh-green/10 rounded-full">
                          <MapPin className="h-4 w-4 text-fresh-green flex-shrink-0" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {prediction.structured_formatting.main_text}
                          </div>
                          <div className="text-sm text-gray-500 truncate">
                            {prediction.structured_formatting.secondary_text}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {query.length >= 2 && predictions.length === 0 && !isLoading && (
                <div className="text-center py-8 text-gray-500">
                  <MapPin className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <p className="text-lg font-medium">No locations found</p>
                  <p className="text-sm">Try a different search term or check your spelling</p>
                </div>
              )}

              {/* Loading state */}
              {isLoading && predictions.length === 0 && (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 mx-auto text-fresh-green animate-spin mb-4" />
                  <p className="text-gray-500">Searching locations...</p>
                </div>
              )}

              {/* Footer */}
              <div className="flex justify-between items-center p-6 pt-4 border-t bg-gray-50">
                <p className="text-xs text-gray-500">Powered by OpenStreetMap</p>
                <div className="flex space-x-3">
                  <Button variant="outline" onClick={handleClose} size="sm">
                    Cancel
                  </Button>
                  {query && predictions.length === 0 && (
                    <Button 
                      onClick={() => updateLocationMutation.mutate(query)}
                      disabled={updateLocationMutation.isPending}
                      className="bg-fresh-green hover:bg-deep-green"
                      size="sm"
                    >
                      {updateLocationMutation.isPending ? "Setting..." : "Use This Location"}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}