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
        <div className="text-center mb-16">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6 drop-shadow-lg">
            <span className="text-fresh-green" style={{ textShadow: '2px 2px 0px black, -2px -2px 0px black, 2px -2px 0px black, -2px 2px 0px black' }}>
              Fresh Fruits from
            </span>
            <span className="text-fruit-yellow block drop-shadow-lg">Local Growers</span>
          </h1>
          <p className="text-xl text-white mb-8 max-w-3xl mx-auto" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0px 0px 8px rgba(0,0,0,0.5)' }}>
            <span className="bg-black/30 px-2 py-1 rounded">
              Discover the freshest fruits from local growers and vendors in your area.
            </span>
            <br />
            <span className="bg-black/30 px-2 py-1 rounded mt-2 inline-block">
              Support your community while enjoying the best seasonal produce.
            </span>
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
          <Card className="bg-white/15 backdrop-blur-sm border-white/25 text-white shadow-lg">
            <CardHeader>
              <MapPin className="h-12 w-12 text-fruit-yellow mb-4" />
              <CardTitle className="text-white font-semibold" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>Find Local Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>
                Discover fruit growers and vendors near you with our location-based search.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/15 backdrop-blur-sm border-white/25 text-white shadow-lg">
            <CardHeader>
              <ShoppingCart className="h-12 w-12 text-fruit-orange mb-4" />
              <CardTitle className="text-white font-semibold" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>Easy Ordering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>
                Browse fresh produce and place orders with simple pickup or delivery options.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/15 backdrop-blur-sm border-white/25 text-white shadow-lg">
            <CardHeader>
              <Users className="h-12 w-12 text-fruit-purple mb-4" />
              <CardTitle className="text-white font-semibold" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>
                Plan group orders with family, office, or community teams for bulk savings.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/15 backdrop-blur-sm border-white/25 text-white shadow-lg">
            <CardHeader>
              <Apple className="h-12 w-12 text-fruit-red mb-4" />
              <CardTitle className="text-white font-semibold" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>Fresh Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white" style={{ textShadow: '1px 1px 0px #22c55e, -1px -1px 0px #22c55e, 1px -1px 0px #22c55e, -1px 1px 0px #22c55e' }}>
                Support local agriculture and enjoy the freshest seasonal fruits available.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <h2 className="text-3xl font-bold text-white mb-4 drop-shadow-lg">
            Ready to taste the difference?
          </h2>
          <p className="text-lg text-white mb-8 drop-shadow-md">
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
