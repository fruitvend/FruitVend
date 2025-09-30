import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Package, Home, ArrowRight, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function OrderConfirmation() {
  const [isCompleting, setIsCompleting] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Complete payment mutation
  const completePayment = useMutation({
    mutationFn: async (paymentIntentId: string) => {
      // Get shipping data from sessionStorage if available
      const shippingData = sessionStorage.getItem('checkout_shipping');
      const teamCheckoutData = localStorage.getItem('team_checkout_data');
      
      return apiRequest('POST', '/api/payment/complete', {
        paymentIntentId,
        shipping: shippingData ? JSON.parse(shippingData) : undefined,
        teamId: teamCheckoutData ? JSON.parse(teamCheckoutData).teamId : null,
      });
    },
    onSuccess: () => {
      // Clear cart queries
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      localStorage.removeItem('team_checkout_data');
      sessionStorage.removeItem('checkout_shipping');
      setIsCompleting(false);
    },
    onError: (error: any) => {
      setCompletionError(error.message || "Failed to complete order");
      setIsCompleting(false);
    },
  });

  // Handle Stripe redirect completion
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentIntentId = urlParams.get('payment_intent');
    const paymentIntentClientSecret = urlParams.get('payment_intent_client_secret');

    if (paymentIntentId && paymentIntentClientSecret) {
      setIsCompleting(true);
      completePayment.mutate(paymentIntentId);
    }
  }, []);

  if (isCompleting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 py-12 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <div className="animate-spin w-12 h-12 border-4 border-fresh-green border-t-transparent rounded-full mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Completing Your Order...</h2>
            <p className="text-gray-600">Please wait while we finalize your purchase.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (completionError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 py-12 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Order Completion Failed</h2>
            <p className="text-gray-600 mb-4">{completionError}</p>
            <p className="text-sm text-gray-500 mb-4">Please contact support if the issue persists.</p>
            <Button asChild>
              <Link href="/">Back to Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-orange-50 py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-fresh-green rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
          <p className="text-gray-600">
            Thank you for your purchase. Your fresh produce order has been successfully placed.
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              What happens next?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-fresh-green text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                1
              </div>
              <div>
                <h3 className="font-medium">Order Processing</h3>
                <p className="text-sm text-gray-600">
                  Your local vendors will prepare your fresh produce order with care.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-fruit-orange text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                2
              </div>
              <div>
                <h3 className="font-medium">Quality Check</h3>
                <p className="text-sm text-gray-600">
                  Each item is carefully selected to ensure peak freshness and quality.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-fruit-purple text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                3
              </div>
              <div>
                <h3 className="font-medium">Delivery/Pickup</h3>
                <p className="text-sm text-gray-600">
                  Your order will be delivered to your address or ready for pickup as scheduled.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Order Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Order Number:</span>
                <span className="font-medium">#FV-{Date.now().toString().slice(-6)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Order Date:</span>
                <span className="font-medium">{new Date().toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Estimated Delivery:</span>
                <span className="font-medium">
                  {new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-4">
          <Button asChild className="flex-1">
            <Link href="/marketplace">
              Continue Shopping
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
          
          <Button variant="outline" asChild className="flex-1">
            <Link href="/">
              <Home className="h-4 w-4 mr-2" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}