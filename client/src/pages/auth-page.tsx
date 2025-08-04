import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Chrome, Twitter, Apple, Smartphone } from "lucide-react";

export default function AuthPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left side - Authentication Form */}
        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-green-700">Welcome to FruitVend</CardTitle>
            <CardDescription>
              Connect with local fruit vendors and discover fresh produce in your area
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Google Login */}
            <Button
              onClick={() => window.location.href = '/api/auth/google'}
              variant="outline"
              className="w-full flex items-center gap-3 h-12 border-2 hover:border-red-300 hover:bg-red-50"
            >
              <Chrome className="w-5 h-5 text-red-500" />
              Continue with Google
            </Button>

            {/* Twitter Login */}
            <Button
              onClick={() => window.location.href = '/api/auth/twitter'}
              variant="outline"
              className="w-full flex items-center gap-3 h-12 border-2 hover:border-blue-300 hover:bg-blue-50"
            >
              <Twitter className="w-5 h-5 text-blue-500" />
              Continue with Twitter
            </Button>

            {/* Apple Login */}
            <Button
              onClick={() => window.location.href = '/api/auth/apple'}
              variant="outline"
              className="w-full flex items-center gap-3 h-12 border-2 hover:border-gray-300 hover:bg-gray-50"
            >
              <Apple className="w-5 h-5 text-gray-700" />
              Continue with Apple
            </Button>

            <Separator className="my-6" />

            {/* Replit Login as fallback */}
            <Button
              onClick={() => window.location.href = '/api/login'}
              variant="outline"
              className="w-full flex items-center gap-3 h-12 border-2 hover:border-green-300 hover:bg-green-50"
            >
              <Smartphone className="w-5 h-5 text-green-600" />
              Continue with Replit
            </Button>

            <p className="text-xs text-gray-500 text-center mt-4">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </CardContent>
        </Card>

        {/* Right side - Hero Section */}
        <div className="text-center lg:text-left space-y-6">
          <div className="space-y-4">
            <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              Fresh Local Produce
              <span className="block text-green-600">At Your Fingertips</span>
            </h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              Connect directly with local fruit vendors, discover seasonal produce, and support your community's agricultural ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <div className="bg-white/70 backdrop-blur-sm rounded-lg p-4 border">
              <h3 className="font-semibold text-green-700 mb-2">🍎 Fresh & Local</h3>
              <p className="text-sm text-gray-600">
                Discover the freshest fruits from vendors in your area
              </p>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-lg p-4 border">
              <h3 className="font-semibold text-green-700 mb-2">🚚 Easy Ordering</h3>
              <p className="text-sm text-gray-600">
                Simple ordering process with pickup and delivery options
              </p>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-lg p-4 border">
              <h3 className="font-semibold text-green-700 mb-2">👥 Team Orders</h3>
              <p className="text-sm text-gray-600">
                Collaborate with your team for bulk purchases
              </p>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-lg p-4 border">
              <h3 className="font-semibold text-green-700 mb-2">📱 Mobile Friendly</h3>
              <p className="text-sm text-gray-600">
                Access FruitVend from any device, anywhere
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}