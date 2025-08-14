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
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Update location mutation
  const updateLocationMutation = useMutation({
    mutationFn: async (location: string) => {
      return apiRequest('PATCH', '/api/auth/profile', { location });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      if (onLocationUpdate) {
        onLocationUpdate(query);
      }
      toast({
        title: "Location Updated",
        description: `Location set to: ${query}`,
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
    if (!input.trim() || input.length < 3) {
      setPredictions([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/locations/autocomplete', {
        input: input.trim()
      }) as { predictions: GooglePlacePrediction[] };
      setPredictions(response.predictions || []);
    } catch (error) {
      console.error('Location autocomplete error:', error);
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounce the API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPredictions(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleLocationSelect = (prediction: GooglePlacePrediction) => {
    const locationName = prediction.description;
    setQuery(locationName);
    setPredictions([]);
    setIsOpen(false);
    
    // Update the user's location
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
    }
  };

  if (variant === "inline") {
    return (
      <div className={`relative ${className}`}>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Location</label>
          <div className="relative">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Enter your location..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="pl-10"
            />
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            {isLoading && (
              <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
            )}
          </div>
        </div>

        {/* Predictions dropdown */}
        {predictions.length > 0 && (
          <Card className="absolute top-full left-0 right-0 mt-1 z-50 max-h-60 overflow-y-auto">
            <CardContent className="p-0">
              {predictions.map((prediction) => (
                <button
                  key={prediction.place_id}
                  onClick={() => handleLocationSelect(prediction)}
                  className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-4 w-4 mt-1 text-gray-400 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {prediction.structured_formatting.main_text}
                      </div>
                      <div className="text-sm text-gray-500">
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

      {/* Location Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Set Your Location</h3>
                <Button variant="ghost" size="sm" onClick={handleClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="space-y-4">
                <div className="relative">
                  <Input
                    ref={inputRef}
                    type="text"
                    placeholder="Search for your city or address..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="pl-10"
                  />
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  {isLoading && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                  )}
                </div>

                {/* Predictions list */}
                {predictions.length > 0 && (
                  <div className="max-h-60 overflow-y-auto border rounded-md">
                    {predictions.map((prediction) => (
                      <button
                        key={prediction.place_id}
                        onClick={() => handleLocationSelect(prediction)}
                        className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                        disabled={updateLocationMutation.isPending}
                      >
                        <div className="flex items-start space-x-3">
                          <MapPin className="h-4 w-4 mt-1 text-gray-400 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-gray-900">
                              {prediction.structured_formatting.main_text}
                            </div>
                            <div className="text-sm text-gray-500">
                              {prediction.structured_formatting.secondary_text}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {query.length >= 3 && predictions.length === 0 && !isLoading && (
                  <div className="text-center py-4 text-gray-500">
                    No locations found. Try a different search term.
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 mt-6">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                {query && (
                  <Button 
                    onClick={() => updateLocationMutation.mutate(query)}
                    disabled={updateLocationMutation.isPending}
                    className="bg-fresh-green hover:bg-deep-green"
                  >
                    {updateLocationMutation.isPending ? "Updating..." : "Set Location"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}