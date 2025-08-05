import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Apple, Users, MapPin, ShoppingCart, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";

export default function Landing() {
  const [authError, setAuthError] = useState<string | null>(null);
  
  useEffect(() => {
    // Check for authentication errors in URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    const details = urlParams.get('details');
    
    if (error) {
      const message = urlParams.get('message');
      
      switch (error) {
        case 'auth_failed':
          setAuthError(`Authentication failed: ${details || 'Please try again'}`);
          break;
        case 'auth_callback_failed':
          setAuthError('Login callback failed. Please try logging in again. If this problem persists, try clearing your browser cache or using an incognito/private window.');
          break;
        case 'callback_failed':
          setAuthError(message || `Login completion failed: ${details || 'Please try again'}`);
          break;
        case 'auth_cancelled':
          setAuthError(message || 'Login was cancelled. Please try again if you want to access FruitVend.');
          break;
        default:
          setAuthError('An authentication error occurred. Please try again.');
      }
      
      // Clear the error parameters from URL after showing the message
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  const handleLogin = () => {
    console.log("FruitVend: Initiating login...");
    console.log("FruitVend: Current URL:", window.location.href);
    console.log("FruitVend: Redirecting to /api/login");
    
    // Clear any existing auth errors
    setAuthError(null);
    
    try {
      window.location.href = "/api/login";
    } catch (error) {
      console.error("FruitVend: Error during login redirect:", error);
      setAuthError("Failed to start login process. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-fresh-green to-deep-green">
      {/* Header */}
      <header className="bg-white/15 backdrop-blur-sm border-b border-white/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Apple className="h-8 w-8 text-fresh-green mr-2" />
              <span className="text-xl font-bold text-fresh-green">FruitVend</span>
            </div>
            <Button 
              onClick={handleLogin}
              className="bg-white text-fresh-green hover:bg-gray-100"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {/* Authentication Error Alert */}
        {authError && (
          <div className="mb-8">
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {authError}
                <br />
                <span className="text-sm text-red-600 mt-2 block">
                  If this problem persists, try clearing your browser cache or using an incognito/private window.
                </span>
              </AlertDescription>
            </Alert>
            <div className="text-center mt-4">
              <Button 
                onClick={() => window.location.href = "/auth-help"}
                variant="outline"
                className="bg-white/80 hover:bg-white"
              >
                Need Help Signing In?
              </Button>
              <Button 
                onClick={() => window.location.href = "/auth-test"}
                variant="outline"
                className="bg-white/60 hover:bg-white/80 ml-4"
              >
                Test Authentication
              </Button>
            </div>
          </div>
        )}
        <div className="text-center mb-16">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6 drop-shadow-lg">
            <span className="text-gray-700" style={{ textShadow: '2px 2px 4px rgba(255,255,255,0.8), 0px 0px 8px rgba(255,255,255,0.4)' }}>
              Fresh Fruits from
            </span>
            <span className="text-fruit-yellow block drop-shadow-lg">Local Growers</span>
          </h1>
          <p className="text-xl text-white mb-8 max-w-3xl mx-auto" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0px 0px 8px rgba(0,0,0,0.5)' }}>
            Discover the freshest fruits from local growers and vendors in your area.
            <br />
            Support your community while enjoying the best seasonal produce.
          </p>
          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-fruit-orange hover:bg-fruit-orange/90 text-white px-8 py-4 text-lg shadow-xl"
          >
            Get Started Today
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300">
            <CardHeader>
              <MapPin className="h-12 w-12 text-fruit-yellow mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Find Local Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Discover fruit growers and vendors near you with our location-based search.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300">
            <CardHeader>
              <ShoppingCart className="h-12 w-12 text-fruit-orange mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Easy Ordering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Browse fresh produce and place orders with simple pickup or delivery options.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300">
            <CardHeader>
              <Users className="h-12 w-12 text-fruit-purple mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Plan group orders with family, office, or community teams for bulk savings.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-xl hover:bg-white/25 transition-all duration-300">
            <CardHeader>
              <Apple className="h-12 w-12 text-fruit-red mb-4" />
              <CardTitle className="text-gray-800 font-semibold text-lg">Fresh Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                Support local agriculture and enjoy the freshest seasonal fruits available.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Ready to taste the difference?
          </h2>
          <p className="text-lg text-gray-700 mb-8">
            Join thousands of satisfied customers supporting local growers.
          </p>
          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-white text-fresh-green hover:bg-gray-100 px-8 py-4 text-lg shadow-xl"
          >
            Start Shopping Now
          </Button>
        </div>
      </main>
    </div>
  );
}
