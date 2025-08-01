import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Apple, Users, MapPin, ShoppingCart } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-10 w-32 h-32 bg-fruit-yellow/30 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-24 h-24 bg-fruit-red/40 rounded-full blur-lg animate-bounce"></div>
        <div className="absolute bottom-32 left-1/4 w-40 h-40 bg-fruit-purple/30 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-20 h-20 bg-fresh-green/40 rounded-full blur-md animate-bounce"></div>
        <div className="absolute top-1/2 left-1/2 w-60 h-60 bg-fruit-orange/20 rounded-full blur-3xl animate-pulse"></div>
      </div>

      {/* Header */}
      <header className="relative bg-white/20 backdrop-blur-md border-b border-white/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Apple className="h-8 w-8 text-white mr-2 drop-shadow-lg" />
              <span className="text-xl font-bold text-white drop-shadow-lg">FruitVend</span>
            </div>
            <Button 
              onClick={handleLogin}
              className="bg-white/90 text-purple-600 hover:bg-white hover:scale-105 transition-all duration-300 font-semibold shadow-lg"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h1 className="text-6xl lg:text-8xl font-bold text-white mb-6 drop-shadow-2xl">
            <span className="bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
              Fresh Fruits
            </span>
            <br />
            <span className="text-white">from</span>
            <br />
            <span className="bg-gradient-to-r from-green-300 via-blue-300 to-purple-300 bg-clip-text text-transparent">
              Local Growers
            </span>
          </h1>
          <p className="text-xl text-white/90 mb-8 max-w-3xl mx-auto drop-shadow-lg font-medium">
            🍎 Discover the freshest fruits from local growers and vendors in your area 🥭
            <br />
            🌱 Support your community while enjoying the best seasonal produce 🍓
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              onClick={handleLogin}
              size="lg"
              className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white px-8 py-4 text-lg font-bold shadow-2xl hover:scale-110 transition-all duration-300 rounded-full"
            >
              🚀 Get Started Today
            </Button>
            <Button 
              onClick={handleLogin}
              size="lg"
              variant="outline"
              className="bg-white/20 border-white/50 text-white hover:bg-white/30 px-8 py-4 text-lg font-bold shadow-lg hover:scale-105 transition-all duration-300 rounded-full backdrop-blur-sm"
            >
              🎯 Learn More
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <Card className="bg-gradient-to-br from-yellow-400/30 to-orange-500/30 backdrop-blur-md border-white/30 text-white shadow-2xl hover:scale-105 transition-all duration-300 hover:shadow-3xl">
            <CardHeader>
              <MapPin className="h-12 w-12 text-yellow-300 mb-4 drop-shadow-lg" />
              <CardTitle className="text-white font-bold text-lg">🗺️ Find Local Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/90 font-medium">
                Discover fruit growers and vendors near you with our smart location-based search system.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-400/30 to-red-500/30 backdrop-blur-md border-white/30 text-white shadow-2xl hover:scale-105 transition-all duration-300 hover:shadow-3xl">
            <CardHeader>
              <ShoppingCart className="h-12 w-12 text-pink-300 mb-4 drop-shadow-lg" />
              <CardTitle className="text-white font-bold text-lg">🛒 Easy Ordering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/90 font-medium">
                Browse fresh produce and place orders with simple pickup or delivery options in seconds.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-400/30 to-indigo-500/30 backdrop-blur-md border-white/30 text-white shadow-2xl hover:scale-105 transition-all duration-300 hover:shadow-3xl">
            <CardHeader>
              <Users className="h-12 w-12 text-purple-300 mb-4 drop-shadow-lg" />
              <CardTitle className="text-white font-bold text-lg">👥 Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/90 font-medium">
                Plan group orders with family, office, or community teams for amazing bulk savings.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-400/30 to-teal-500/30 backdrop-blur-md border-white/30 text-white shadow-2xl hover:scale-105 transition-all duration-300 hover:shadow-3xl">
            <CardHeader>
              <Apple className="h-12 w-12 text-green-300 mb-4 drop-shadow-lg" />
              <CardTitle className="text-white font-bold text-lg">🍎 Fresh Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/90 font-medium">
                Support local agriculture and enjoy the freshest seasonal fruits available daily.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16 relative">
          <div className="absolute inset-0 bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 shadow-2xl"></div>
          <div className="relative p-12">
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
                Ready to taste the difference?
              </span>
            </h2>
            <p className="text-xl text-white/90 mb-8 font-medium">
              🎉 Join thousands of satisfied customers supporting local growers 🌟
              <br />
              💚 Fresh • Local • Sustainable • Delicious 🥇
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={handleLogin}
                size="lg"
                className="bg-gradient-to-r from-green-500 to-teal-600 hover:from-green-600 hover:to-teal-700 text-white px-10 py-4 text-xl font-bold shadow-2xl hover:scale-110 transition-all duration-300 rounded-full"
              >
                🛍️ Start Shopping Now
              </Button>
              <Button 
                onClick={handleLogin}
                size="lg"
                variant="outline"
                className="bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white border-0 px-10 py-4 text-xl font-bold shadow-2xl hover:scale-110 transition-all duration-300 rounded-full"
              >
                🚀 Become a Vendor
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
