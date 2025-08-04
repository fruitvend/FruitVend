import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Chrome, Twitter, Apple, Smartphone, Eye, EyeOff, Mail } from "lucide-react";
import { z } from "zod";

const registerSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type RegisterData = z.infer<typeof registerSchema>;
type LoginData = z.infer<typeof loginSchema>;

export default function AuthPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeTab, setActiveTab] = useState("oauth");
  const { toast } = useToast();

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const res = await apiRequest("POST", "/api/register", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Account created successfully",
        description: "Welcome to FruitVend!",
      });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginData) => {
      const res = await apiRequest("POST", "/api/login", data);
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Welcome back!",
        description: "You've been successfully logged in.",
      });
      
      // Redirect based on user type
      if (data.isVendor) {
        setLocation("/vendor-dashboard");
      } else {
        setLocation("/");
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onRegister = (data: RegisterData) => {
    registerMutation.mutate(data);
  };

  const onLogin = (data: LoginData) => {
    loginMutation.mutate(data);
  };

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
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="oauth">Quick Sign In</TabsTrigger>
                <TabsTrigger value="form">Create Account</TabsTrigger>
              </TabsList>

              {/* OAuth Tab */}
              <TabsContent value="oauth" className="space-y-4 mt-6">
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

                {/* Replit Login */}
                <Button
                  onClick={() => window.location.href = '/api/auth/replit'}
                  variant="outline"
                  className="w-full flex items-center gap-3 h-12 border-2 hover:border-orange-300 hover:bg-orange-50"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#F26207">
                    <path d="M7.45 8.8v6.4L16 12l-8.55-3.2zm0-8.8v6.4L19.12 12 7.45 18.4v6.4L24 12 7.45 0z"/>
                  </svg>
                  Continue with Replit
                </Button>

                {/* Email Login */}
                <Button
                  onClick={() => setActiveTab("form")}
                  variant="outline"
                  className="w-full flex items-center gap-3 h-12 border-2 hover:border-orange-300 hover:bg-orange-50"
                >
                  <Mail className="w-5 h-5 text-orange-600" />
                  Continue with Email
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
              </TabsContent>

              {/* Form Tab */}
              <TabsContent value="form" className="space-y-4 mt-6">
                <Tabs defaultValue="register" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="register">Sign Up</TabsTrigger>
                    <TabsTrigger value="login">Sign In</TabsTrigger>
                  </TabsList>

                  {/* Register Form */}
                  <TabsContent value="register" className="mt-4">
                    <Form {...registerForm}>
                      <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={registerForm.control}
                            name="firstName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>First Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="John" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={registerForm.control}
                            name="lastName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Last Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="Doe" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        
                        <FormField
                          control={registerForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input placeholder="john@example.com" type="email" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={registerForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    placeholder="Enter your password" 
                                    type={showPassword ? "text" : "password"} 
                                    {...field} 
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                    onClick={() => setShowPassword(!showPassword)}
                                  >
                                    {showPassword ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={registerForm.control}
                          name="confirmPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Confirm Password</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    placeholder="Confirm your password" 
                                    type={showConfirmPassword ? "text" : "password"} 
                                    {...field} 
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                  >
                                    {showConfirmPassword ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <Button 
                          type="submit" 
                          className="w-full bg-green-600 hover:bg-green-700"
                          disabled={registerMutation.isPending}
                        >
                          {registerMutation.isPending ? "Creating Account..." : "Create Account"}
                        </Button>
                      </form>
                    </Form>
                  </TabsContent>

                  {/* Login Form */}
                  <TabsContent value="login" className="mt-4">
                    <Form {...loginForm}>
                      <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                        <FormField
                          control={loginForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input placeholder="john@example.com" type="email" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={loginForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    placeholder="Enter your password" 
                                    type={showPassword ? "text" : "password"} 
                                    {...field} 
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                    onClick={() => setShowPassword(!showPassword)}
                                  >
                                    {showPassword ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <Button 
                          type="submit" 
                          className="w-full bg-green-600 hover:bg-green-700"
                          disabled={loginMutation.isPending}
                        >
                          {loginMutation.isPending ? "Signing In..." : "Sign In"}
                        </Button>
                      </form>
                    </Form>
                  </TabsContent>
                </Tabs>
              </TabsContent>
            </Tabs>

            <p className="text-xs text-gray-500 text-center mt-6">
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