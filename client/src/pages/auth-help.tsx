import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Apple, ArrowLeft, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { useLocation } from "wouter";

export default function AuthHelp() {
  const [, setLocation] = useLocation();

  const handleRetryLogin = () => {
    console.log("Retrying authentication...");
    window.location.href = "/api/login";
  };

  const handleClearAndRetry = () => {
    console.log("Clearing session and retrying authentication...");
    // Clear any stored session data
    localStorage.clear();
    sessionStorage.clear();
    
    // Clear cookies by setting them to expire
    document.cookie.split(";").forEach(cookie => {
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    });
    
    // Retry login
    setTimeout(() => {
      window.location.href = "/api/login";
    }, 500);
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
              onClick={() => setLocation("/")}
              variant="ghost"
              className="text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Authentication Help
          </h1>
          <p className="text-xl text-green-100">
            Having trouble signing in? Here are some solutions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Quick Fixes */}
          <Card className="bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center text-fresh-green">
                <RefreshCw className="h-5 w-5 mr-2" />
                Quick Fixes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={handleRetryLogin}
                className="w-full bg-fresh-green hover:bg-fresh-green/90"
              >
                Retry Login
              </Button>
              
              <Button 
                onClick={handleClearAndRetry}
                variant="outline"
                className="w-full"
              >
                Clear Session & Retry
              </Button>
              
              <Button 
                onClick={() => window.open("/api/login", "_blank")}
                variant="outline"
                className="w-full"
              >
                Try in New Tab
              </Button>
            </CardContent>
          </Card>

          {/* Common Issues */}
          <Card className="bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center text-orange-600">
                <AlertCircle className="h-5 w-5 mr-2" />
                Common Issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-400 rounded-full mt-2 flex-shrink-0"></div>
                  <span><strong>Stuck at consent page:</strong> This usually resolves by trying again or clearing your browser data.</span>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-400 rounded-full mt-2 flex-shrink-0"></div>
                  <span><strong>Browser blocking:</strong> Try disabling ad blockers or using incognito mode.</span>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-400 rounded-full mt-2 flex-shrink-0"></div>
                  <span><strong>Network issues:</strong> Check your internet connection and try again.</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Step by Step Solutions */}
        <Card className="bg-white/95 backdrop-blur-sm mb-8">
          <CardHeader>
            <CardTitle className="flex items-center text-blue-600">
              <CheckCircle2 className="h-5 w-5 mr-2" />
              Step-by-Step Solutions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">1. Basic Troubleshooting</h3>
                <ul className="space-y-1 text-sm text-gray-600 ml-4">
                  <li>• Refresh the page and try again</li>
                  <li>• Clear your browser cache and cookies</li>
                  <li>• Disable browser extensions temporarily</li>
                  <li>• Try using incognito/private browsing mode</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">2. If You're Stuck at the Consent Page</h3>
                <ul className="space-y-1 text-sm text-gray-600 ml-4">
                  <li>• Wait 30 seconds and click "Allow" or "Continue"</li>
                  <li>• If the page doesn't respond, close the tab and try again</li>
                  <li>• Try using a different browser</li>
                  <li>• Check if you have multiple Replit accounts and are signed into the wrong one</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">3. Advanced Solutions</h3>
                <ul className="space-y-1 text-sm text-gray-600 ml-4">
                  <li>• Clear all site data for this domain</li>
                  <li>• Sign out of all Replit accounts and try again</li>
                  <li>• Contact support if the issue persists</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Alert className="bg-blue-50 border-blue-200">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Still having trouble?</strong> If none of these solutions work, please try accessing FruitVend from a different device or network. 
            The issue may be related to your current browser or network configuration.
          </AlertDescription>
        </Alert>
      </main>
    </div>
  );
}