import { useEffect, useState } from "react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Package,
  Truck,
  Clock,
  CheckCircle,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Orders() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { openCart } = useGlobalCart();
  const queryClient = useQueryClient();
  const [trackingOrder, setTrackingOrder] = useState<any | null>(null);
  const [contactOrder, setContactOrder] = useState<any | null>(null);
  const [reviewOrder, setReviewOrder] = useState<any | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const { data: orders, isLoading: ordersLoading, error } = useQuery({
    queryKey: ["/api/orders"],
    enabled: isAuthenticated,
  });

  const selectedVendorOrder = contactOrder || reviewOrder;
  const vendorId = selectedVendorOrder?.vendorId;
  const {
    data: vendor,
    isLoading: vendorLoading,
    error: vendorError,
  } = useQuery({
    queryKey: [`/api/vendors/${vendorId || "none"}`],
    enabled: Boolean(vendorId),
  });

  const reorderMutation = useMutation({
    mutationFn: async (order: any) => {
      if (!Array.isArray(order.items) || order.items.length === 0) {
        throw new Error("This order does not have any available items to reorder.");
      }

      await Promise.all(
        order.items.map((item: any) => {
          if (!item.productId) {
            throw new Error("One of the products in this order is no longer available.");
          }

          return apiRequest("POST", "/api/cart", {
            productId: item.productId,
            quantity: item.quantity,
          });
        }),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      openCart();
      toast({
        title: "Items added to cart",
        description: "The items from your order are ready to review.",
      });
    },
    onError: (reorderError: any) => {
      toast({
        title: "Unable to reorder",
        description: reorderError?.message || "Some items could not be added to your cart.",
        variant: "destructive",
      });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewOrder) {
        throw new Error("Choose an order to review.");
      }

      const response = await apiRequest(
        "POST",
        `/api/vendors/${reviewOrder.vendorId}/reviews`,
        {
          orderId: reviewOrder.id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
        },
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      setReviewOrder(null);
      toast({
        title: "Review submitted",
        description: "Thank you for helping other customers choose a vendor.",
      });
    },
    onError: (reviewError: any) => {
      toast({
        title: "Unable to submit review",
        description: reviewError?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleOpenReview = (order: any) => {
    setReviewOrder(order);
    setReviewRating(5);
    setReviewComment("");
  };

  const handleSendReview = () => reviewMutation.mutate();

  // Handle unauthorized errors at page level
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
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
  }, [error, toast]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'confirmed':
      case 'packed':
        return <Package className="h-4 w-4" />;
      case 'in_transit':
        return <Truck className="h-4 w-4" />;
      case 'delivered':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
      case 'packed':
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'in_transit':
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const trackingSteps = [
    { status: "pending", label: "Order placed", icon: Clock },
    { status: "confirmed", label: "Order confirmed", icon: CheckCircle },
    { status: "packed", label: "Order packed", icon: Package },
    { status: "in_transit", label: "Out for delivery", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle },
  ];

  const getTrackingStepIndex = (status: string) => {
    if (status === "processing") return 2;
    if (status === "shipped") return 3;
    return trackingSteps.findIndex((step) => step.status === status);
  };

  if (isLoading || !isAuthenticated) {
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Your Orders
          </h1>
          <p className="text-xl text-gray-700">
            Track your fruit orders and manage deliveries
          </p>
        </div>
      </section>

      {/* Orders List */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {ordersLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">Loading your orders...</p>
            </div>
          ) : !orders || orders.length === 0 ? (
            <div className="text-center py-16">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No orders yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Start shopping to place your first order
              </p>
              <Button 
                className="bg-fresh-green hover:bg-deep-green"
                onClick={() => window.location.href = '/'}
              >
                Start Shopping
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order: any) => (
                <Card key={order.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Order #{order.id.slice(-8).toUpperCase()}
                        </CardTitle>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Placed on {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className={getStatusColor(order.status)}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(order.status)}
                          <span className="capitalize">{order.status.replace('_', ' ')}</span>
                        </div>
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">
                            Total: ${order.totalAmount}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Delivery: {order.deliveryType}
                          </p>
                          {order.deliveryDate && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Scheduled: {new Date(order.deliveryDate).toLocaleDateString()}
                              {order.deliveryTimeSlot && ` • ${order.deliveryTimeSlot}`}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <div className="flex flex-col sm:flex-row gap-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => setTrackingOrder(order)}
                          >
                            Track Order
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => setContactOrder(order)}
                          >
                            Contact Vendor
                          </Button>
                        </div>
                      )}
                      
                      {order.status === 'delivered' && (
                        <div className="flex flex-wrap gap-3">
                          {order.review && (
                            <Badge variant="secondary">
                              Reviewed ({order.review.rating}/5)
                            </Badge>
                          )}
                          {!order.review && (
                            <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => reorderMutation.mutate(order)}
                            disabled={reorderMutation.isPending}
                          >
                            Reorder
                          </Button>
                          <Button
                            size="sm"
                            className="bg-fresh-green hover:bg-deep-green"
                            onClick={() => handleOpenReview(order)}
                          >
                            Leave Review
                          </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />

      <Dialog
        open={Boolean(trackingOrder)}
        onOpenChange={(open) => !open && setTrackingOrder(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Track Order #{trackingOrder?.id?.slice(-8).toUpperCase()}
            </DialogTitle>
            <DialogDescription>
              Follow the progress of your order from confirmation to delivery.
            </DialogDescription>
          </DialogHeader>

          {trackingOrder && (
            <div className="space-y-5 py-2">
              {trackingOrder.status === "cancelled" ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  This order was cancelled.
                </div>
              ) : (
                <div className="space-y-4">
                  {trackingSteps.map((step, index) => {
                    const currentIndex = getTrackingStepIndex(trackingOrder.status);
                    const isComplete = currentIndex >= index;
                    const StepIcon = step.icon;

                    return (
                      <div key={step.status} className="flex items-start gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            isComplete
                              ? "bg-fresh-green text-white"
                              : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          <StepIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 pt-1">
                          <p
                            className={`font-medium ${
                              isComplete ? "text-gray-900" : "text-gray-500"
                            }`}
                          >
                            {step.label}
                          </p>
                          {step.status === trackingOrder.status && (
                            <p className="text-sm text-fresh-green">
                              Current status
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
                <p>
                  <span className="font-medium text-gray-900">Delivery type:</span>{" "}
                  {trackingOrder.deliveryType || "Delivery"}
                </p>
                {trackingOrder.deliveryDate && (
                  <p className="mt-1">
                    <span className="font-medium text-gray-900">Scheduled:</span>{" "}
                    {new Date(trackingOrder.deliveryDate).toLocaleDateString()}
                    {trackingOrder.deliveryTimeSlot &&
                      ` • ${trackingOrder.deliveryTimeSlot}`}
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setTrackingOrder(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(contactOrder)}
        onOpenChange={(open) => !open && setContactOrder(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Contact Vendor</DialogTitle>
            <DialogDescription>
              Contact the vendor about order #
              {contactOrder?.id?.slice(-8).toUpperCase()}.
            </DialogDescription>
          </DialogHeader>

          {vendorLoading ? (
            <div className="py-8 text-center text-sm text-gray-600">
              Loading vendor contact details...
            </div>
          ) : vendorError || !vendor ? (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
              Vendor contact details are not available for this order.
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {vendor.businessName}
                </h3>
                <p className="text-sm text-gray-600">
                  We recommend including your order number in any message.
                </p>
              </div>

              <div className="space-y-3">
                {vendor.email && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-auto w-full justify-start whitespace-normal py-3 text-left"
                  >
                    <a
                      href={`mailto:${vendor.email}?subject=${encodeURIComponent(
                        `Question about order #${contactOrder?.id?.slice(-8).toUpperCase()}`
                      )}`}
                    >
                      <Mail className="mr-2 shrink-0" />
                      <span className="break-all">{vendor.email}</span>
                    </a>
                  </Button>
                )}
                {vendor.phone && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-auto w-full justify-start py-3 text-left"
                  >
                    <a href={`tel:${vendor.phone}`}>
                      <Phone className="mr-2 shrink-0" />
                      <span>{vendor.phone}</span>
                    </a>
                  </Button>
                )}
                {vendor.address && (
                  <div className="flex items-start gap-2 rounded-md bg-gray-50 p-3 text-sm text-gray-700">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                    <span>{vendor.address}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setContactOrder(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(reviewOrder)}
        onOpenChange={(open) => !open && setReviewOrder(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Leave a Review</DialogTitle>
            <DialogDescription>
              Share feedback about your experience with this vendor. Your rating will appear on vendor cards.
            </DialogDescription>
          </DialogHeader>

          {vendorLoading ? (
            <div className="py-8 text-center text-sm text-gray-600">
              Loading vendor details...
            </div>
          ) : (
            <div className="space-y-5 py-2">
              <div>
                <Label>Rating</Label>
                <div className="mt-2 flex gap-2" role="group" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <Button
                      key={rating}
                      type="button"
                      variant={reviewRating === rating ? "default" : "outline"}
                      className={reviewRating === rating ? "bg-fresh-green hover:bg-deep-green" : ""}
                      onClick={() => setReviewRating(rating)}
                      aria-label={`${rating} out of 5 stars`}
                    >
                      {rating}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="review-comment">Comments</Label>
                <Textarea
                  id="review-comment"
                  className="mt-2"
                  placeholder="Tell the vendor about your experience..."
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewOrder(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendReview}
              disabled={vendorLoading || reviewMutation.isPending}
              className="bg-fresh-green hover:bg-deep-green"
            >
              {reviewMutation.isPending ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
