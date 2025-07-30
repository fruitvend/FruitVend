import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Apple, Users, MapPin, ShoppingCart } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-fresh-green to-deep-green">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Apple className="h-8 w-8 text-white mr-2" />
              <span className="text-xl font-bold text-white">FruitVend</span>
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
        <div className="text-center mb-16">
          <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6">
            Fresh Fruits from 
            <span className="text-fruit-yellow block">Local Growers</span>
          </h1>
          <p className="text-xl text-green-100 mb-8 max-w-3xl mx-auto">
            Discover the freshest fruits from local growers and vendors in your area. 
            Support your community while enjoying the best seasonal produce.
          </p>
          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-fruit-orange hover:bg-fruit-orange/90 text-white px-8 py-4 text-lg"
          >
            Get Started Today
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
            <CardHeader>
              <MapPin className="h-12 w-12 text-fruit-yellow mb-4" />
              <CardTitle>Find Local Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-green-100">
                Discover fruit growers and vendors near you with our location-based search.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
            <CardHeader>
              <ShoppingCart className="h-12 w-12 text-fruit-orange mb-4" />
              <CardTitle>Easy Ordering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-green-100">
                Browse fresh produce and place orders with simple pickup or delivery options.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
            <CardHeader>
              <Users className="h-12 w-12 text-fruit-purple mb-4" />
              <CardTitle>Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-green-100">
                Plan group orders with family, office, or community teams for bulk savings.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
            <CardHeader>
              <Apple className="h-12 w-12 text-fruit-red mb-4" />
              <CardTitle>Fresh Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-green-100">
                Support local agriculture and enjoy the freshest seasonal fruits available.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to taste the difference?
          </h2>
          <p className="text-lg text-green-100 mb-8">
            Join thousands of satisfied customers supporting local growers.
          </p>
          <Button 
            onClick={handleLogin}
            size="lg"
            className="bg-white text-fresh-green hover:bg-gray-100 px-8 py-4 text-lg"
          >
            Start Shopping Now
          </Button>
        </div>
      </main>
    </div>
  );
}
