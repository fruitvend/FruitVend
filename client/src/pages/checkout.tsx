import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useState, useEffect } from "react";
import { ShoppingCart, MapPin, CreditCard, Package, ArrowLeft, Apple, Users } from "lucide-react";
import { Link } from "wouter";

// Load Stripe
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

// Shipping form schema
const shippingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(2, "State is required"),
  zipCode: z.string().min(5, "ZIP code must be at least 5 digits"),
  country: z.string().min(1, "Country is required"),
  deliveryInstructions: z.string().optional(),
});

type ShippingFormData = z.infer<typeof shippingSchema>;

// Payment form component
function CheckoutForm({ 
  cartItems, 
  shippingData, 
  onPaymentSuccess 
}: { 
  cartItems: any[], 
  shippingData: ShippingFormData,
  onPaymentSuccess: () => void 
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/order-confirmation`,
        },
        redirect: "if_required",
      });

      if (error) {
        toast({
          title: "Payment Failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Payment Successful",
          description: "Your order has been placed successfully!",
        });
        onPaymentSuccess();
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
        <PaymentElement 
          options={{
            layout: "tabs"
          }}
        />
      </div>
      
      <Button 
        type="submit" 
        disabled={!stripe || !elements || isProcessing}
        className="w-full bg-fresh-green hover:bg-deep-green text-white py-3 text-lg"
        size="lg"
      >
        {isProcessing ? "Processing..." : `Complete Order - $${cartItems.reduce((sum, item) => {
          const product = item.product || item;
          return sum + (parseFloat(product.price || '0') * (item.quantity || 1));
        }, 0).toFixed(2)}`}
      </Button>
    </form>
  );
}

export default function Checkout() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [clientSecret, setClientSecret] = useState("");
  const [currentStep, setCurrentStep] = useState<"shipping" | "payment">("shipping");

  // Check if this is a team checkout
  const isTeamCheckout = new URLSearchParams(window.location.search).get('team') === 'true';
  const [teamCheckoutData, setTeamCheckoutData] = useState<any>(null);

  // Get team checkout data from localStorage
  useEffect(() => {
    if (isTeamCheckout) {
      try {
        const teamData = localStorage.getItem('team_checkout_data');
        if (teamData) {
          const parsedData = JSON.parse(teamData);
          setTeamCheckoutData(parsedData);
          console.log('Team checkout data loaded:', parsedData);
        }
      } catch (error) {
        console.error('Error reading team checkout data:', error);
      }
    }
  }, [isTeamCheckout]);

  // Fetch cart items (only for authenticated users)
  const { data: serverCartItems = [], isLoading: cartLoading } = useQuery<any[]>({
    queryKey: isTeamCheckout && teamCheckoutData?.teamId 
      ? ["/api/cart", { teamId: teamCheckoutData.teamId }]
      : ["/api/cart"],
    queryFn: isTeamCheckout && teamCheckoutData?.teamId 
      ? async () => {
          const response = await fetch(`/api/cart?teamId=${teamCheckoutData.teamId}`, {
            credentials: 'include',
          });
          if (!response.ok) throw new Error('Failed to fetch team cart');
          return response.json();
        }
      : undefined,
    enabled: !!user && (!isTeamCheckout || !!teamCheckoutData?.teamId),
  });

  // Get local cart items for non-authenticated users
  const getLocalCartItems = () => {
    if (typeof window === 'undefined') return [];
    try {
      const savedCart = localStorage.getItem('fruitvend_local_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      console.error('Error reading local cart:', error);
      return [];
    }
  };

  // Use appropriate cart based on checkout type
  const cartItems = isTeamCheckout && teamCheckoutData?.cartItems 
    ? teamCheckoutData.cartItems 
    : (user ? serverCartItems : getLocalCartItems());

  // Shipping form
  const form = useForm<ShippingFormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: user?.email || "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      country: "United States",
      deliveryInstructions: "",
    },
  });

  // Create payment intent
  const createPaymentIntent = useMutation({
    mutationFn: async (shippingData: ShippingFormData) => {
      const total = cartItems.reduce((sum: number, item: any) => {
        const product = item.product || item;
        return sum + (parseFloat(product.price || '0') * (item.quantity || 1));
      }, 0);

      return apiRequest('POST', '/api/create-payment-intent', {
        amount: total,
        shipping: shippingData,
        teamId: isTeamCheckout ? teamCheckoutData?.teamId : null,
        teamName: isTeamCheckout ? teamCheckoutData?.teamName : null,
        cartItems: cartItems.map((item: any) => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          teamId: isTeamCheckout ? teamCheckoutData?.teamId : null,
        })),
      });
    },
    onSuccess: async (response: Response) => {
      const data = await response.json();
      console.log("Payment intent response:", data);
      setClientSecret(data.clientSecret);
      setCurrentStep("payment");
    },
    onError: (error: any) => {
      toast({
        title: "Payment Setup Failed",
        description: error.message || "Unable to setup payment. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle shipping form submission
  const onShippingSubmit = (data: ShippingFormData) => {
    createPaymentIntent.mutate(data);
  };

  // Handle successful payment
  const handlePaymentSuccess = () => {
    // Invalidate appropriate cart queries
    if (isTeamCheckout && teamCheckoutData?.teamId) {
      queryClient.invalidateQueries({ queryKey: ['/api/cart', { teamId: teamCheckoutData.teamId }] });
      // Clear team checkout data from localStorage
      localStorage.removeItem('team_checkout_data');
    } else {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    }
    window.location.href = "/order-confirmation";
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-fresh-green border-t-transparent rounded-full" />
      </div>
    );
  }

  // Show empty cart message
  if (!cartLoading && cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 py-8">
        <div className="container mx-auto px-4 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-6 w-6" />
                {isTeamCheckout ? 'Team Cart is Empty' : 'Your Cart is Empty'}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p>{isTeamCheckout 
                ? 'No items found in the team cart. Return to team workspace to add products.' 
                : 'Add some fresh products to your cart before checking out.'}</p>
              <Button asChild>
                <Link href={isTeamCheckout ? "/team" : "/marketplace"}>
                  {isTeamCheckout ? 'Back to Teams' : 'Browse Products'}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const total = cartItems.reduce((sum: number, item: any) => {
    const product = item.product || item;
    return sum + (parseFloat(product.price || '0') * (item.quantity || 1));
  }, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" asChild className="mb-4">
            <Link href={isTeamCheckout ? "/team" : "/"}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {isTeamCheckout ? 'Back to Team Workspace' : 'Back to Shopping'}
            </Link>
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">
            {isTeamCheckout ? 'Team Checkout' : 'Checkout'}
          </h1>
          <p className="text-gray-600">
            {isTeamCheckout 
              ? `Complete order for ${teamCheckoutData?.teamName || 'your team'}` 
              : 'Complete your fresh produce order'}
          </p>
          {isTeamCheckout && teamCheckoutData?.teamName && (
            <div className="mt-2 inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
              <Users className="h-4 w-4 mr-1" />
              {teamCheckoutData.teamName}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  {isTeamCheckout ? 'Team Order Summary' : 'Order Summary'}
                </CardTitle>
                {isTeamCheckout && teamCheckoutData?.teamName && (
                  <p className="text-sm text-gray-600 flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    For {teamCheckoutData.teamName}
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {cartItems.map((item: any) => {
                  const product = item.product || item;
                  return (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-md flex items-center justify-center flex-shrink-0">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover rounded-md"
                          />
                        ) : (
                          <Apple className="h-6 w-6 text-gray-500" />
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{product.name}</h4>
                        <p className="text-sm text-gray-600">
                          ${product.price} {product.unit}
                        </p>
                        <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      
                      <div className="text-right">
                        <span className="font-medium">
                          ${(parseFloat(product.price || '0') * (item.quantity || 1)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                
                <Separator />
                
                <div className="flex justify-between items-center font-bold text-lg">
                  <span>Total:</span>
                  <span className="text-fresh-green">${total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Checkout Form */}
          <div className="lg:col-span-2">
            {currentStep === "shipping" ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Shipping Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onShippingSubmit)} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>First Name</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Last Name</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input {...field} type="email" />
                              </FormControl>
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
                                <Input {...field} type="tel" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Street Address</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>City</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="state"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>State</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="zipCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>ZIP Code</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Country</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="deliveryInstructions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Delivery Instructions (Optional)</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Any special delivery instructions..."
                                rows={3}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button 
                        type="submit" 
                        className="w-full bg-fresh-green hover:bg-deep-green"
                        disabled={createPaymentIntent.isPending}
                      >
                        {createPaymentIntent.isPending ? "Setting up payment..." : "Continue to Payment"}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {clientSecret ? (
                    <Elements 
                      stripe={stripePromise} 
                      options={{ 
                        clientSecret,
                        appearance: {
                          theme: 'stripe'
                        }
                      }}
                    >
                      <CheckoutForm 
                        cartItems={cartItems}
                        shippingData={form.getValues()}
                        onPaymentSuccess={handlePaymentSuccess}
                      />
                    </Elements>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>Please complete the shipping information above to proceed with payment.</p>
                      {currentStep === "payment" && (
                        <p className="text-sm mt-2">Setting up payment form...</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}