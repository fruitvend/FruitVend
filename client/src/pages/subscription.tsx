import { useState, useEffect } from "react";
import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Crown, Star, Zap, AlertCircle, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import PlanComparisonSlider from "@/components/plan-comparison-slider";
import type { SubscriptionPlan } from "@shared/schema";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
const stripePromise = import.meta.env.VITE_STRIPE_PUBLIC_KEY 
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
  : null;

const SubscribeForm = ({ planId, vendorId, onSuccess }: { planId: string; vendorId: string; onSuccess: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin + '/vendor-dashboard',
      },
    });

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Subscription Successful",
        description: "Welcome to your premium plan!",
      });
      // Invalidate vendor subscription cache to refresh the dashboard
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-subscription"] });
      onSuccess();
    }

    setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button type="submit" disabled={!stripe || isProcessing} className="w-full">
        {isProcessing ? "Processing..." : "Subscribe Now"}
      </Button>
    </form>
  );
};

const SubscriptionCheckout = ({ plan, vendorId, onBack }: { 
  plan: SubscriptionPlan; 
  vendorId: string; 
  onBack: () => void;
}) => {
  const [clientSecret, setClientSecret] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/create-subscription", { 
        planId: plan.id, 
        vendorId 
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Failed to create subscription");
      }
      
      return response.json();
    },
    onSuccess: (data: any) => {
      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
      } else if (data.success) {
        // For basic plan or if no payment required, mark as successful
        toast({
          title: "Subscription Activated!",
          description: `Your ${plan?.name || 'subscription'} plan is now active.`,
        });
        // Invalidate vendor subscription cache to refresh the dashboard
        queryClient.invalidateQueries({ queryKey: ["/api/vendor-subscription"] });
        onBack();
      } else {
        toast({
          title: "Setup Error",
          description: "Payment setup not available. Please contact support.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = () => {
    console.log('Debug - Creating subscription:', { planId: plan.id, vendorId });
    createSubscriptionMutation.mutate();
  };

  const handleSuccess = () => {
    onBack();
    toast({
      title: "Success!",
      description: "Your subscription is now active!",
    });
  };

  if (!clientSecret) {
    return (
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Subscribe to {plan?.name || 'Plan'}</CardTitle>
            <CardDescription>
              ${plan?.price || '0.00'}/month - {plan?.description || 'No description'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(() => {
                try {
                  const features = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features;
                  if (Array.isArray(features)) {
                    return features.map((feature: string, index: number) => (
                      <div key={index} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ));
                  }
                  return (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">{String(features)}</span>
                    </div>
                  );
                } catch (e) {
                  return (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">{String(plan.features)}</span>
                    </div>
                  );
                }
              })()}
            </div>
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" onClick={onBack}>
              Back
            </Button>
            <Button onClick={handleSubscribe} disabled={createSubscriptionMutation.isPending}>
              {createSubscriptionMutation.isPending ? "Setting up..." : "Continue to Payment"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Complete Your Subscription</CardTitle>
          <CardDescription>
            {plan?.name || 'Plan'} - ${plan?.price || '0.00'}/month
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stripePromise ? (
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <SubscribeForm planId={plan.id} vendorId={vendorId} onSuccess={handleSuccess} />
            </Elements>
          ) : (
            <div className="text-center py-4">
              <AlertCircle className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
              <p className="text-sm text-gray-600">
                Payment processing is currently unavailable. Please contact support.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default function Subscription() {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [location] = useLocation();

  // Get current vendor information for the authenticated user
  const { data: vendor } = useQuery<any>({
    queryKey: ['/api/vendors/by-user', user?.id],
    enabled: !!user?.id,
  });

  const vendorId = vendor?.id || '';

  // Debug vendor information
  console.log('Debug - Subscription page:', { 
    user: user?.id, 
    vendor: vendor?.id, 
    vendorId,
    isAuthenticated: !!user 
  });

  const { data: plansResponse, isLoading, error, refetch } = useQuery<SubscriptionPlan[]>({
    queryKey: ['/api/subscription-plans'],
    retry: (failureCount, error) => {
      console.log(`Retry attempt ${failureCount}`, error);
      return failureCount < 5; // More aggressive retry
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    staleTime: 0, // Always fresh for production debugging
    gcTime: 0, // No cache for debugging (gcTime replaces cacheTime in v5)
  });

  // Safely extract plans from response - handle both array and object responses
  const plans = React.useMemo(() => {
    console.log('=== PROCESSING PLANS RESPONSE ===');
    console.log('Raw plansResponse:', plansResponse);
    console.log('Type of plansResponse:', typeof plansResponse);
    console.log('Is array:', Array.isArray(plansResponse));
    
    // Handle direct array response
    if (Array.isArray(plansResponse)) {
      console.log('Direct array response with', plansResponse.length, 'plans');
      return plansResponse;
    }
    
    // Handle wrapped response (e.g., {data: [...], success: true})
    if (plansResponse && typeof plansResponse === 'object' && 'data' in plansResponse) {
      const data = (plansResponse as any).data;
      console.log('Wrapped response, extracting data:', data);
      if (Array.isArray(data)) {
        console.log('Extracted array with', data.length, 'plans');
        return data;
      }
    }
    
    // Handle single object that might be an array-like
    if (plansResponse && typeof plansResponse === 'object' && !Array.isArray(plansResponse)) {
      console.log('Object response, checking for array-like properties');
      // Check if it has numeric keys (array-like object)
      const keys = Object.keys(plansResponse);
      const isArrayLike = keys.length > 0 && keys.every(key => /^\d+$/.test(key));
      if (isArrayLike) {
        const arrayified = Object.values(plansResponse);
        console.log('Converted array-like object to array with', arrayified.length, 'items');
        return arrayified as SubscriptionPlan[];
      }
    }
    
    console.log('No valid plans data found, returning empty array');
    return [];
  }, [plansResponse]);

  // Enhanced debugging for production  
  console.log('=== SUBSCRIPTION PLANS DEBUG ===');
  console.log('Environment:', import.meta.env.MODE);
  console.log('API Base URL:', window.location.origin);
  console.log('Plans loading:', isLoading);
  console.log('Plans error:', error);
  console.log('Raw plansResponse:', plansResponse);
  console.log('Processed plans:', plans);
  console.log('Plans length:', Array.isArray(plans) ? plans.length : 0);
  console.log('Plans type:', typeof plans);
  console.log('Is plans array:', Array.isArray(plans));
  if (Array.isArray(plans) && plans.length > 0) {
    console.log('First plan:', plans[0]);
    console.log('First plan keys:', Object.keys(plans[0] || {}));
    console.log('First plan name:', plans[0]?.name);
    console.log('First plan price:', plans[0]?.price);
  } else if (error) {
    console.log('Error details:', error);
    console.log('Error message:', (error as any)?.message);
    console.log('Error status:', (error as any)?.status);
  }
  console.log('=== END PLANS DEBUG ===');

  // Auto-select plan based on URL parameter
  useEffect(() => {
    if (Array.isArray(plans) && plans.length > 0 && !selectedPlan) {
      const urlParams = new URLSearchParams(window.location.search);
      const planParam = urlParams.get('plan');
      
      if (planParam) {
        const plan = plans.find((p: SubscriptionPlan) => p?.name?.toLowerCase() === planParam.toLowerCase());
        if (plan) {
          setSelectedPlan(plan);
        }
      }
    }
  }, [plans, selectedPlan]);

  const getPlanIcon = (planName?: string) => {
    if (!planName) return <Check className="h-6 w-6" />;
    switch (planName.toLowerCase()) {
      case 'basic':
        return <Zap className="h-6 w-6" />;
      case 'professional':
        return <Star className="h-6 w-6" />;
      case 'premium':
        return <Crown className="h-6 w-6" />;
      default:
        return <Check className="h-6 w-6" />;
    }
  };

  const getPlanColor = (planName?: string) => {
    if (!planName) return 'border-gray-200 dark:border-gray-800';
    switch (planName.toLowerCase()) {
      case 'basic':
        return 'border-blue-200 dark:border-blue-800';
      case 'professional':
        return 'border-green-200 dark:border-green-800';
      case 'premium':
        return 'border-purple-200 dark:border-purple-800';
      default:
        return 'border-gray-200 dark:border-gray-800';
    }
  };

  if (selectedPlan) {
    return (
      <SubscriptionCheckout 
        plan={selectedPlan} 
        vendorId={vendorId}
        onBack={() => setSelectedPlan(null)} 
      />
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="mt-2">Loading subscription plans...</p>
        </div>
      </div>
    );
  }

  // Handle error states and empty plans
  if (error) {
    console.error('Plans fetch error:', error);
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Unable to Load Plans</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            There was an error loading subscription plans. Please refresh the page or contact support.
          </p>
          <Button onClick={() => window.location.reload()}>
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  if (!Array.isArray(plans) || plans.length === 0) {
    console.warn('No plans available - Debug info:', {
      plansResponse,
      plans,
      isLoading,
      error,
      isArray: Array.isArray(plans),
      length: Array.isArray(plans) ? plans.length : 'N/A'
    });
    
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Plans Available</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Subscription plans are not currently available. Please check back later.
          </p>
          <div className="space-y-2">
            <Button onClick={() => refetch()}>
              Retry Loading
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh Page
            </Button>
          </div>
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded text-left text-xs">
              <strong>Debug Info:</strong>
              <pre>{JSON.stringify({ plansResponse, plans, error }, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Show debug information and vendor creation option if user doesn't have a vendor account
  if (!vendor && user) {
    console.log('Debug - User exists but no vendor found:', { user: user?.id, vendor });
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto text-center">
          <Card>
            <CardHeader>
              <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <CardTitle>Vendor Account Required</CardTitle>
              <CardDescription>
                You need to create a vendor account before subscribing to a plan.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Link href="/vendor-registration" className="w-full">
                <Button className="w-full">
                  Create Vendor Account
                </Button>
              </Link>
            </CardFooter>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Choose Your Plan
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Unlock premium features to grow your fruit business. Start with any plan and upgrade anytime.
        </p>
      </div>

      <Tabs defaultValue="interactive" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-8">
          <TabsTrigger value="interactive" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Interactive View
          </TabsTrigger>
          <TabsTrigger value="classic" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Classic View
          </TabsTrigger>
        </TabsList>

        <TabsContent value="interactive">
          <PlanComparisonSlider 
            plans={plans} 
            onSelectPlan={setSelectedPlan}
          />
        </TabsContent>

        <TabsContent value="classic">
          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {Array.isArray(plans) ? plans.map((plan: SubscriptionPlan) => (
              <Card key={plan.id} className={`relative ${getPlanColor(plan?.name)} hover:shadow-lg transition-shadow`}>
                {plan?.name?.toLowerCase() === 'professional' && (
                  <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white">
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-2">
                    {getPlanIcon(plan?.name)}
                  </div>
                  <CardTitle className="text-xl">{plan?.name || 'Unknown Plan'}</CardTitle>
                  <CardDescription>{plan?.description || 'No description available'}</CardDescription>
                  <div className="text-3xl font-bold text-gray-900 dark:text-white">
                    ${plan?.price || '0.00'}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400">/month</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(() => {
                      try {
                        const features = typeof plan?.features === 'string' ? JSON.parse(plan.features) : plan?.features;
                        if (Array.isArray(features)) {
                          return features.map((feature: string, index: number) => (
                            <div key={index} className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                              <span className="text-sm">{feature}</span>
                            </div>
                          ));
                        }
                        return (
                          <div className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                            <span className="text-sm">{String(features)}</span>
                          </div>
                        );
                      } catch (e) {
                        return (
                          <div className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                            <span className="text-sm">{String(plan?.features || 'Standard features included')}</span>
                          </div>
                        );
                      }
                    })()}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full" 
                    onClick={() => setSelectedPlan(plan)}
                    variant={plan?.name?.toLowerCase() === 'professional' ? 'default' : 'outline'}
                  >
                    Get Started
                  </Button>
                </CardFooter>
              </Card>
            )) : (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-500">No subscription plans available</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <div className="text-center mt-8">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          All plans include secure payment processing and can be canceled anytime.
        </p>
        <Link href="/vendor-dashboard">
          <Button variant="ghost" className="mt-2">
            ← Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}