import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";
import { Apple, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

export default function AuthTest() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [testResults, setTestResults] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  const runAuthTest = async () => {
    setTesting(true);
    try {
      const response = await fetch('/api/debug/strategies');
      const data = await response.json();
      setTestResults(data);
    } catch (error) {
      setTestResults({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
    setTesting(false);
  };

  const StatusBadge = ({ status, children }: { status: 'success' | 'error' | 'loading'; children: ReactNode }) => {
    const icons = {
      success: <CheckCircle2 className="h-3 w-3" />,
      error: <XCircle className="h-3 w-3" />,
      loading: <RefreshCw className="h-3 w-3 animate-spin" />
    };
    
    const colors = {
      success: "bg-green-100 text-green-800",
      error: "bg-red-100 text-red-800", 
      loading: "bg-blue-100 text-blue-800"
    };

    return (
      <Badge variant="outline" className={colors[status]}>
        {icons[status]}
        <span className="ml-1">{children}</span>
      </Badge>
    );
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
              <span className="ml-4 text-sm text-green-100">Authentication Test</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Authentication Status
          </h1>
          <p className="text-xl text-green-100">
            Real-time authentication system diagnostics
          </p>
        </div>

        <div className="space-y-6">
          {/* Authentication Status */}
          <Card className="bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Authentication Status</span>
                <div className="flex space-x-2">
                  {isLoading && <StatusBadge status="loading">Loading</StatusBadge>}
                  {!isLoading && isAuthenticated && <StatusBadge status="success">Authenticated</StatusBadge>}
                  {!isLoading && !isAuthenticated && <StatusBadge status="error">Not Authenticated</StatusBadge>}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-medium">User Status:</span>
                  <span className={`${isAuthenticated ? 'text-green-600' : 'text-red-600'}`}>
                    {isLoading ? 'Loading...' : isAuthenticated ? 'Logged In' : 'Not Logged In'}
                  </span>
                </div>
                
                {user && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">User ID:</span>
                      <span className="text-gray-600">{user.id}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Email:</span>
                      <span className="text-gray-600">{user.email || 'Not provided'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Role:</span>
                      <span className="text-gray-600">{user.role}</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Auth Actions */}
          <Card className="bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Authentication Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4">
                {!isAuthenticated ? (
                  <Button 
                    onClick={() => window.location.href = "/api/login"}
                    className="bg-fresh-green hover:bg-fresh-green/90"
                  >
                    Try Login
                  </Button>
                ) : (
                  <Button 
                    onClick={() => window.location.href = "/api/logout"}
                    variant="outline"
                  >
                    Logout
                  </Button>
                )}
                
                <Button 
                  onClick={runAuthTest}
                  disabled={testing}
                  variant="outline"
                >
                  {testing ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : null}
                  Test Auth System
                </Button>
                
                <Button 
                  onClick={() => window.location.href = "/"}
                  variant="ghost"
                >
                  Back to App
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* System Diagnostics */}
          {testResults && (
            <Card className="bg-white/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>System Diagnostics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <span className="font-medium">Current Hostname:</span>
                    <span className="ml-2 text-gray-600">{testResults.hostname}</span>
                  </div>
                  
                  <div>
                    <span className="font-medium">Target Strategy:</span>
                    <span className="ml-2 text-gray-600">{testResults.targetStrategy}</span>
                  </div>
                  
                  <div>
                    <span className="font-medium">Available Strategies:</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {testResults.availableStrategies?.map((strategy: string) => (
                        <Badge key={strategy} variant="outline" className="text-xs">
                          {strategy}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  {testResults.error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                      <span className="text-red-600 font-medium">Error:</span>
                      <span className="ml-2 text-red-600">{testResults.error}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Instructions */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-2">How to test authentication:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Click "Test Auth System" to check if authentication strategies are properly configured</li>
                  <li>If not authenticated, click "Try Login" to test the login flow</li>
                  <li>This should redirect you to Replit's authorization page</li>
                  <li>After authorizing, you should be redirected back here as an authenticated user</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}