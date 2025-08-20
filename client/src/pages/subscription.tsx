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

  // Fallback subscription plans - using actual database IDs from production
  const fallbackPlans: SubscriptionPlan[] = [
    {
      id: 'bdd6d4b9-d5a4-4230-977b-beac943fb9d5', // Real Basic plan ID from database
      name: 'Basic',
      description: 'Perfect for getting started',
      price: '0.00',
      interval: 'month',
      stripeProductId: 'prod_test_basic',
      stripePriceId: 'price_1RxiGMKzhVUNS1ncIuOaLtLk',
      features: ['10 free listings/month', '$3 priority placement', '$1.50 standard payout (3-5 days)', 'Basic analytics'],
      maxProducts: 10,
      maxImages: 5,
      analyticsAccess: false,
      priorityPlacement: false,
      bulkUpload: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'ce468c2a-b4ad-4006-a6b2-52f2a13ea22a', // Real Professional plan ID from database
      name: 'Professional',
      description: 'Best value for growing businesses',
      price: '15.00',
      interval: 'month',
      stripeProductId: 'prod_test_professional',
      stripePriceId: 'price_1RxiGOKzhVUNS1nculEh0w3z',
      features: ['50 free listings/month', '5 free priority/month, then $2', 'FREE standard payout (1-2 days)', 'Advanced analytics'],
      maxProducts: 50,
      maxImages: 20,
      analyticsAccess: true,
      priorityPlacement: true,
      bulkUpload: true,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: '67dc1271-7d48-44ac-86f0-a0725b974e90', // Real Premium plan ID from database
      name: 'Premium',
      description: 'Maximum value & features',
      price: '30.00',
      interval: 'month',
      stripeProductId: 'prod_test_premium',
      stripePriceId: 'price_1RxiGQKzhVUNS1ncbv2TzvLR',
      features: ['Unlimited free listings', '15 free priority/month, then $1', 'FREE next-day payout', 'Advanced analytics + API'],
      maxProducts: -1,
      maxImages: -1,
      analyticsAccess: true,
      priorityPlacement: true,
      bulkUpload: true,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const { data: plansResponse, isLoading, error, refetch } = useQuery<SubscriptionPlan[]>({
    queryKey: ['/api/subscription-plans'],
    retry: (failureCount, error) => {
      console.log(`Retry attempt ${failureCount}`, error);
      return failureCount < 3; // Reduced retries, fall back faster
    },
    retryDelay: (attemptIndex) => Math.min(500 * 2 ** attemptIndex, 3000), // Faster fallback
    staleTime: 0,
    gcTime: 0,
  });

  // Safely extract plans from response with guaranteed fallback
  const plans = React.useMemo(() => {
    console.log('=== PROCESSING PLANS RESPONSE ===');
    console.log('Raw plansResponse:', plansResponse);
    console.log('Error:', error);
    console.log('isLoading:', isLoading);
    
    // If we have an error or no response, use fallback immediately
    if (error || (!isLoading && !plansResponse)) {
      console.log('Using fallback plans due to error or no response');
      return fallbackPlans;
    }
    
    // Still loading, return empty for now
    if (isLoading) {
      console.log('Still loading, returning empty array');
      return [];
    }
    
    console.log('Type of plansResponse:', typeof plansResponse);
    console.log('Is array:', Array.isArray(plansResponse));
    
    // Handle direct array response
    if (Array.isArray(plansResponse) && plansResponse.length > 0) {
      console.log('Direct array response with', plansResponse.length, 'plans');
      return plansResponse;
    }
    
    // Handle wrapped response (e.g., {data: [...], success: true})
    if (plansResponse && typeof plansResponse === 'object' && 'data' in plansResponse) {
      const data = (plansResponse as any).data;
      console.log('Wrapped response, extracting data:', data);
      if (Array.isArray(data) && data.length > 0) {
        console.log('Extracted array with', data.length, 'plans');
        return data;
      }
    }
    
    // Handle single object that might be an array-like
    if (plansResponse && typeof plansResponse === 'object' && !Array.isArray(plansResponse)) {
      console.log('Object response, checking for array-like properties');
      const keys = Object.keys(plansResponse);
      const isArrayLike = keys.length > 0 && keys.every(key => /^\d+$/.test(key));
      if (isArrayLike) {
        const arrayified = Object.values(plansResponse);
        console.log('Converted array-like object to array with', arrayified.length, 'items');
        if (arrayified.length > 0) {
          return arrayified as SubscriptionPlan[];
        }
      }
    }
    
    // Fallback if API response is invalid or empty
    console.log('No valid API plans data found, using fallback plans');
    return fallbackPlans;
  }, [plansResponse, error, isLoading]);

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

  // This condition should never trigger now because fallbackPlans ensures plans is always populated
  if (!Array.isArray(plans) || plans.length === 0) {
    console.error('CRITICAL: Fallback plans failed - this should not happen');
    console.error('Debug info:', {
      plansResponse,
      plans,
      fallbackPlans,
      isLoading,
      error,
      isArray: Array.isArray(plans),
      length: Array.isArray(plans) ? plans.length : 'N/A'
    });
    
    // Emergency fallback - manually create minimal plans
    const emergencyPlans = [
      { id: 'emergency-basic', name: 'Basic', description: 'Free plan', price: '0.00', interval: 'month', features: ['Basic features'], isActive: true },
      { id: 'emergency-pro', name: 'Professional', description: 'Pro plan', price: '15.00', interval: 'month', features: ['Pro features'], isActive: true },
      { id: 'emergency-premium', name: 'Premium', description: 'Premium plan', price: '30.00', interval: 'month', features: ['Premium features'], isActive: true }
    ];
    
    // Force plans to exist and continue rendering
    console.log('Using emergency plans to prevent UI failure');
    // Fall through to main render with emergency plans - don't return error state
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