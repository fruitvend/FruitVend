import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertVendorSchema } from "@shared/schema";
import { z } from "zod";
import { Leaf, MapPin, Clock, Truck, Star, DollarSign, Shield, CheckCircle } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { AddressAutocomplete } from "@/components/address-autocomplete";

const vendorRegistrationSchema = insertVendorSchema.extend({
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  businessName: z.string().min(2, "Business name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
});

type VendorRegistrationForm = z.infer<typeof vendorRegistrationSchema>;

export default function VendorRegistration() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Debug logging for vendor registration page load
  console.log("=== VENDOR REGISTRATION PAGE LOADED ===");
  console.log("User state:", { user: !!user, isAuthenticated, isLoading });
  console.log("User data:", user);
  console.log("Post-login action from localStorage:", localStorage.getItem('fruitvend_post_login_action'));
  console.log("Current URL:", window.location.href);

  // Check if user is already a vendor
  const { data: existingVendor } = useQuery({
    queryKey: ['/api/vendors/by-user', (user as any)?.id],
    enabled: !!(user as any)?.id,
  });

  // Handle unauthorized errors at page level
  useEffect(() => {
    console.log("=== VENDOR REGISTRATION AUTH CHECK ===");
    console.log("isLoading:", isLoading);
    console.log("isAuthenticated:", isAuthenticated);
    console.log("user:", user);
    
    if (!isLoading && !isAuthenticated) {
      console.log("User not authenticated on vendor registration page");
      // Don't redirect immediately, let them see the login prompt
      return;
    }
    
    if (!isLoading && isAuthenticated && user) {
      console.log("User authenticated on vendor registration page:", user);
    }
  }, [isAuthenticated, isLoading, toast, user]);

  const form = useForm<VendorRegistrationForm>({
    resolver: zodResolver(vendorRegistrationSchema),
    defaultValues: {
      businessName: "",
      description: "",
      address: "",
      phone: "",
      latitude: "0",
      longitude: "0",
      isActive: true,
      deliveryAvailable: false,
      pickupAvailable: true,
    }
  });

  const createVendorMutation = useMutation({
    mutationFn: async (vendorData: VendorRegistrationForm) => {
      const response = await apiRequest("POST", "/api/vendors", {
        ...vendorData,
        userId: (user as any)?.id,
      });
      return response.json();
    },
    onSuccess: (vendor) => {
      queryClient.invalidateQueries({ queryKey: ['/api/vendors'] });
      toast({
        title: "Success!",
        description: "Your vendor registration has been submitted successfully!",
      });
      setLocation("/vendor-dashboard");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to register vendor",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VendorRegistrationForm) => {
    if (!agreedToTerms) {
      toast({
        title: "Terms Required",
        description: "Please agree to the terms and conditions",
        variant: "destructive",
      });
      return;
    }
    createVendorMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Loading...</h1>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Show login prompt for non-authenticated users
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Join FruitVend as a Vendor
            </h1>
            <p className="text-xl text-gray-700">
              Connect with local customers and grow your fruit business
            </p>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {/* Account Creation Section */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-center flex items-center justify-center space-x-2">
                <Shield className="h-8 w-8 text-fresh-green" />
                <span>Create Your Vendor Account</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <p className="text-lg text-gray-600">
                To register as a vendor on FruitVend, you'll need to create an account first. 
                This ensures secure access to your vendor dashboard and business management tools.
              </p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="font-semibold text-blue-900 mb-3">What happens when you create an account:</h3>
                <ul className="text-left text-blue-800 space-y-2">
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <span>Secure login access to your vendor dashboard</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <span>Ability to manage your products and orders</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <span>Access to analytics and business insights</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <span>Direct communication with customers</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <Button 
                  onClick={() => window.location.href = "/api/login"}
                  className="bg-fresh-green hover:bg-deep-green"
                  size="lg"
                >
                  Create Account & Continue Registration
                </Button>
                
                <p className="text-sm text-gray-500">
                  Already have an account? 
                  <button 
                    onClick={() => window.location.href = "/api/login"}
                    className="text-fresh-green hover:text-deep-green font-medium ml-1"
                  >
                    Sign in here
                  </button>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Benefits Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl text-center">Why Join FruitVend?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-6 w-6 text-fresh-green" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Local Discovery</h3>
                    <p className="text-gray-600">Connect with customers in your area looking for fresh, local produce</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <DollarSign className="h-6 w-6 text-fresh-green" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Competitive Fees</h3>
                    <p className="text-gray-600">Low transaction fees with transparent pricing tiers</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Truck className="h-6 w-6 text-fresh-green" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Flexible Delivery</h3>
                    <p className="text-gray-600">Choose pickup, delivery, or both to serve your customers</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Shield className="h-6 w-6 text-fresh-green" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Secure Payments</h3>
                    <p className="text-gray-600">Safe and secure payment processing with fast payouts</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Footer />
      </div>
    );
  }

  if (existingVendor) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <CheckCircle className="h-16 w-16 text-fresh-green mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-4">You're Already a Vendor!</h1>
            <p className="text-lg text-gray-600 mb-8">
              You already have a vendor account with us. Access your dashboard to manage your business.
            </p>
            <Link href="/vendor-dashboard">
              <Button className="bg-fresh-green hover:bg-deep-green">
                Go to Vendor Dashboard
              </Button>
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Join FruitVend as a Vendor
          </h1>
          <p className="text-xl text-gray-700">
            Connect with local customers and grow your fruit business
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {step === 1 && (
          <div className="space-y-8">
            {/* Benefits Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl text-center">Why Join FruitVend?</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="h-6 w-6 text-fresh-green" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Local Discovery</h3>
                      <p className="text-gray-600">Connect with customers in your area looking for fresh, local produce</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <DollarSign className="h-6 w-6 text-fresh-green" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Competitive Fees</h3>
                      <p className="text-gray-600">Low transaction fees with transparent pricing tiers</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Truck className="h-6 w-6 text-fresh-green" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Flexible Delivery</h3>
                      <p className="text-gray-600">Choose pickup, delivery, or both to serve your customers</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-fresh-green/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Shield className="h-6 w-6 text-fresh-green" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Secure Payments</h3>
                      <p className="text-gray-600">Safe and secure payment processing with fast payouts</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-8 text-center">
                  <Button 
                    onClick={() => setStep(2)}
                    className="bg-fresh-green hover:bg-deep-green"
                    size="lg"
                  >
                    Get Started
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Vendor Registration</CardTitle>
              <p className="text-gray-600">
                Tell us about your business and start selling on FruitVend
              </p>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Business Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Business Information</h3>
                    
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Green Valley Farms" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Tell customers about your farm, growing practices, and what makes your produce special..."
                              rows={3}
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            A good description helps customers understand your business and what you offer
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="(555) 123-4567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Location</h3>
                    
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Address</FormLabel>
                          <FormControl>
                            <AddressAutocomplete
                              value={field.value || ""}
                              onChange={field.onChange}
                              onLocationSelect={(lat, lng) => {
                                form.setValue("latitude", lat.toString());
                                form.setValue("longitude", lng.toString());
                              }}
                              placeholder="Start typing your business address..."
                            />
                          </FormControl>
                          <FormDescription>
                            Start typing to see address suggestions. This helps customers find you accurately.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Service Options */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Service Options</h3>
                    
                    <FormField
                      control={form.control}
                      name="pickupAvailable"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value || false}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              Pickup Available
                            </FormLabel>
                            <FormDescription>
                              Customers can pick up orders at your location
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="deliveryAvailable"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value || false}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              Delivery Available
                            </FormLabel>
                            <FormDescription>
                              You offer delivery service to customers
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Terms and Conditions */}
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="terms"
                        checked={agreedToTerms}
                        onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
                      />
                      <div className="grid gap-1.5 leading-none">
                        <label
                          htmlFor="terms"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          I agree to the terms and conditions
                        </label>
                        <p className="text-xs text-muted-foreground">
                          By registering, you agree to our vendor terms of service and fee structure.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setStep(1)}
                    >
                      Back
                    </Button>
                    <Button 
                      type="submit" 
                      className="bg-fresh-green hover:bg-deep-green"
                      disabled={createVendorMutation.isPending}
                    >
                      {createVendorMutation.isPending ? "Registering..." : "Complete Registration"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </div>

      <Footer />
    </div>
  );
}