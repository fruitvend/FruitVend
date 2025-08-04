import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-orange-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-orange-50 px-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
          <CardHeader className="text-center pb-8">
            <div className="text-4xl font-bold mb-2">
              <span className="bg-gradient-to-r from-green-600 to-orange-500 bg-clip-text text-transparent">
                🍎 FruitVend
              </span>
            </div>
            <CardTitle className="text-2xl font-bold text-gray-800">Welcome Back</CardTitle>
            <CardDescription className="text-gray-600">
              Sign in to your account to discover fresh, local produce in your area.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="pt-0">
            <div className="space-y-4">
              <Button
                onClick={() => window.location.href = "/api/login"}
                size="lg"
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Continue with Replit
              </Button>
              
              <div className="text-center text-sm text-gray-500">
                New to FruitVend?{" "}
                <button 
                  onClick={() => window.location.href = "/api/login"}
                  className="text-green-600 hover:text-green-700 font-medium hover:underline"
                >
                  Create an account
                </button>
              </div>
            </div>
            
            <div className="mt-8 p-4 bg-green-50 rounded-lg border border-green-200">
              <h3 className="font-semibold text-green-800 mb-2">What you can do:</h3>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Discover local fruit vendors near you</li>
                <li>• Browse fresh seasonal produce</li>
                <li>• Create team orders with friends</li>
                <li>• Track your orders and deliveries</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}