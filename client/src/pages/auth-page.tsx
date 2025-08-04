import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Mail, Lock, User, Check } from "lucide-react";
import { SiGoogle, SiGithub, SiX } from "react-icons/si";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: ""
  });
  const [showEmailSent, setShowEmailSent] = useState(false);

  // Redirect if already authenticated
  if (!isLoading && user) {
    setLocation("/");
    return null;
  }

  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const res = await apiRequest("POST", "/api/login", credentials);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Welcome back!",
        description: "You have successfully signed in to FruitVend.",
      });
      setLocation("/");
    },
    onError: (error: any) => {
      const message = error.message || "Login failed. Please check your credentials.";
      toast({
        title: "Sign In Failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: any) => {
      const res = await apiRequest("POST", "/api/register", userData);
      return await res.json();
    },
    onSuccess: () => {
      setShowEmailSent(true);
      toast({
        title: "Account Created!",
        description: "Please check your email to verify your account.",
      });
    },
    onError: (error: any) => {
      const message = error.message || "Registration failed. Please try again.";
      toast({
        title: "Registration Failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  const resendVerificationMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("POST", "/api/resend-verification", { email });
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Verification Email Sent",
        description: "Please check your email for the verification link.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send verification email.",
        variant: "destructive",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate(loginData);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!registerData.email || !registerData.password || !registerData.firstName) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    if (registerData.password.length < 6) {
      toast({
        title: "Weak Password",
        description: "Password must be at least 6 characters long.",
        variant: "destructive",
      });
      return;
    }

    const { confirmPassword, ...userData } = registerData;
    registerMutation.mutate(userData);
  };

  if (showEmailSent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <Mail className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl text-green-700">Check Your Email</CardTitle>
            <CardDescription>
              We've sent a verification link to <strong>{registerData.email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Check className="h-4 w-4" />
              <AlertDescription>
                Click the verification link in your email to activate your account, then return here to sign in.
              </AlertDescription>
            </Alert>
            
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">Didn't receive the email?</p>
              <Button
                variant="outline"
                onClick={() => resendVerificationMutation.mutate(registerData.email)}
                disabled={resendVerificationMutation.isPending}
                className="w-full"
              >
                {resendVerificationMutation.isPending ? "Sending..." : "Resend Verification Email"}
              </Button>
            </div>

            <div className="text-center">
              <Button
                variant="link"
                onClick={() => setShowEmailSent(false)}
                className="text-green-600"
              >
                Back to Sign In
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8 items-center min-h-screen">
          {/* Left Column - Auth Forms */}
          <div className="max-w-md mx-auto w-full">
            <div className="text-center mb-8">
              <Link href="/">
                <Button variant="ghost" className="text-2xl font-bold text-green-700 hover:text-green-800">
                  🍎 FruitVend
                </Button>
              </Link>
              <p className="text-gray-600 mt-2">Fresh fruits from local growers</p>
            </div>

            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="register">Create Account</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <Card>
                  <CardHeader>
                    <CardTitle>Welcome Back</CardTitle>
                    <CardDescription>
                      Sign in to your FruitVend account to continue shopping for fresh produce.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* OAuth Buttons */}
                    <div className="space-y-3 mb-6">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/google"}
                      >
                        <SiGoogle className="mr-2 h-4 w-4" />
                        Continue with Google
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/github"}
                      >
                        <SiGithub className="mr-2 h-4 w-4" />
                        Continue with GitHub
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/twitter"}
                      >
                        <SiX className="mr-2 h-4 w-4" />
                        Continue with X (Twitter)
                      </Button>
                    </div>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <Separator className="w-full" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">Or continue with email</span>
                      </div>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4 mt-6">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            id="login-email"
                            type="email"
                            placeholder="Enter your email"
                            value={loginData.email}
                            onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                            className="pl-10"
                            disabled={loginMutation.isPending}
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="login-password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            id="login-password"
                            type="password"
                            placeholder="Enter your password"
                            value={loginData.password}
                            onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                            className="pl-10"
                            disabled={loginMutation.isPending}
                            required
                          />
                        </div>
                      </div>

                      <Button
                        type="submit"
                        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? "Signing In..." : "Sign In"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="register">
                <Card>
                  <CardHeader>
                    <CardTitle>Create Your Account</CardTitle>
                    <CardDescription>
                      Join FruitVend to discover fresh, local produce in your area.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* OAuth Buttons */}
                    <div className="space-y-3 mb-6">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/google"}
                      >
                        <SiGoogle className="mr-2 h-4 w-4" />
                        Continue with Google
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/github"}
                      >
                        <SiGithub className="mr-2 h-4 w-4" />
                        Continue with GitHub
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => window.location.href = "/api/auth/twitter"}
                      >
                        <SiX className="mr-2 h-4 w-4" />
                        Continue with X (Twitter)
                      </Button>
                    </div>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <Separator className="w-full" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">Or create account with email</span>
                      </div>
                    </div>

                    <form onSubmit={handleRegister} className="space-y-4 mt-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="register-firstName">First Name *</Label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                              id="register-firstName"
                              type="text"
                              placeholder="John"
                              value={registerData.firstName}
                              onChange={(e) => setRegisterData(prev => ({ ...prev, firstName: e.target.value }))}
                              className="pl-10"
                              disabled={registerMutation.isPending}
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="register-lastName">Last Name</Label>
                          <Input
                            id="register-lastName"
                            type="text"
                            placeholder="Doe"
                            value={registerData.lastName}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, lastName: e.target.value }))}
                            disabled={registerMutation.isPending}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="register-email">Email Address *</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            id="register-email"
                            type="email"
                            placeholder="john@example.com"
                            value={registerData.email}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, email: e.target.value }))}
                            className="pl-10"
                            disabled={registerMutation.isPending}
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="register-password">Password *</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            id="register-password"
                            type="password"
                            placeholder="At least 6 characters"
                            value={registerData.password}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, password: e.target.value }))}
                            className="pl-10"
                            disabled={registerMutation.isPending}
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="register-confirmPassword">Confirm Password *</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            id="register-confirmPassword"
                            type="password"
                            placeholder="Confirm your password"
                            value={registerData.confirmPassword}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                            className="pl-10"
                            disabled={registerMutation.isPending}
                            required
                          />
                        </div>
                      </div>

                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          By creating an account, you agree to receive email notifications about orders and updates.
                        </AlertDescription>
                      </Alert>

                      <Button
                        type="submit"
                        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                        disabled={registerMutation.isPending}
                      >
                        {registerMutation.isPending ? "Creating Account..." : "Create Account"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column - Hero Section */}
          <div className="hidden lg:block">
            <div className="text-center space-y-6">
              <div className="text-6xl mb-8">🍎🥕🍊</div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Fresh Produce from
                <span className="text-green-600 block">Local Growers</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 max-w-md mx-auto">
                Connect with local fruit and vegetable vendors in your community. 
                Support sustainable farming and enjoy the freshest produce.
              </p>
              
              <div className="grid grid-cols-2 gap-6 max-w-md mx-auto">
                <div className="text-center">
                  <div className="text-2xl mb-2">🌱</div>
                  <h3 className="font-semibold text-gray-800">Local & Fresh</h3>
                  <p className="text-sm text-gray-600">Directly from nearby farms</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl mb-2">🚚</div>
                  <h3 className="font-semibold text-gray-800">Easy Delivery</h3>
                  <p className="text-sm text-gray-600">Fast and reliable service</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl mb-2">👥</div>
                  <h3 className="font-semibold text-gray-800">Team Orders</h3>
                  <p className="text-sm text-gray-600">Group purchases with friends</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl mb-2">💚</div>
                  <h3 className="font-semibold text-gray-800">Support Local</h3>
                  <p className="text-sm text-gray-600">Help your community thrive</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}