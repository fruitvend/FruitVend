import { useAuth } from "@/hooks/useAuth";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginTest() {
  const { user, isLoading, isAuthenticated } = useAuth();

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Test Page</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Authentication Status:</h3>
              {isLoading ? (
                <p className="text-blue-600">Loading authentication status...</p>
              ) : isAuthenticated ? (
                <div className="text-green-600">
                  <p>✅ Authenticated successfully!</p>
                  <div className="mt-4 p-4 bg-green-50 rounded-lg">
                    <h4 className="font-semibold">User Details:</h4>
                    <pre className="text-sm mt-2 overflow-auto">
                      {JSON.stringify(user, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-red-600">❌ Not authenticated</p>
              )}
            </div>

            <div className="flex gap-4">
              {!isAuthenticated ? (
                <Button onClick={handleLogin} className="bg-fresh-green hover:bg-deep-green">
                  Test Login
                </Button>
              ) : (
                <Button onClick={handleLogout} variant="outline">
                  Test Logout
                </Button>
              )}
            </div>

            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-2">Debug Information:</h3>
              <div className="space-y-2 text-sm">
                <p><strong>Loading:</strong> {isLoading.toString()}</p>
                <p><strong>Authenticated:</strong> {isAuthenticated.toString()}</p>
                <p><strong>User object:</strong> {user ? 'Present' : 'Null'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Footer />
    </div>
  );
}