import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { CartProvider } from "@/components/cart-provider";
import { CartSyncHandler } from "@/components/cart-sync-handler";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Marketplace from "@/pages/marketplace";
import Vendors from "@/pages/vendors";
import TeamWorkspace from "@/pages/team-workspace";
import Orders from "@/pages/orders";
import VendorDashboard from "@/pages/vendor-dashboard";
import Subscription from "@/pages/subscription";
import FeeManagement from "@/pages/fee-management";
import VendorRegistration from "@/pages/vendor-registration";
import VendorSupport from "@/pages/vendor-support";
import SellerResources from "@/pages/seller-resources";
import AddProduct from "@/pages/add-product";
import EditProduct from "@/pages/edit-product";
import VendorProducts from "@/pages/vendor-products";
import VendorOrders from "@/pages/vendor-orders";
import AllCategories from "@/pages/all-categories";
import AuthHelp from "@/pages/auth-help";
import AuthTest from "@/pages/auth-test";
import LoginTest from "@/pages/login-test";
import FeaturedProducts from "@/pages/featured-products";
import Checkout from "@/pages/checkout";
import OrderConfirmation from "@/pages/order-confirmation";
import UserSettings from "@/pages/user-settings";
import VerifyEmail from "@/pages/verify-email";
import CustomAuth from "@/pages/custom-auth";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import VendorShop from "@/pages/vendor-shop";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/marketplace" component={Marketplace} />
          <Route path="/team" component={() => {
            // Redirect to login when trying to access team without authentication
            window.location.href = "/api/login";
            return <div>Redirecting to login...</div>;
          }} />
          <Route path="/featured-products" component={FeaturedProducts} />
          <Route path="/all-categories" component={AllCategories} />
          <Route path="/categories" component={AllCategories} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/order-confirmation" component={OrderConfirmation} />
          <Route path="/vendor/:id" component={VendorShop} />
          <Route path="/vendor-registration" component={VendorRegistration} />
          <Route path="/auth-help" component={AuthHelp} />
          <Route path="/auth-test" component={AuthTest} />
          <Route path="/login-test" component={LoginTest} />
          <Route path="/verify-email" component={VerifyEmail} />
          <Route path="/auth" component={CustomAuth} />
          <Route path="/forgot-password" component={ForgotPassword} />
          <Route path="/reset-password" component={ResetPassword} />
        </>
      ) : (
        <>
          <Route path="/" component={Marketplace} />
          <Route path="/vendors" component={Vendors} />
          <Route path="/vendor/:id" component={VendorShop} />
          <Route path="/team" component={TeamWorkspace} />
          <Route path="/orders" component={Orders} />
          <Route path="/user-settings" component={UserSettings} />
          <Route path="/vendor-dashboard" component={VendorDashboard} />
          <Route path="/subscription" component={Subscription} />
          <Route path="/fee-management" component={FeeManagement} />
          <Route path="/vendor-registration" component={VendorRegistration} />
          <Route path="/vendor-support" component={VendorSupport} />
          <Route path="/seller-resources" component={SellerResources} />
          <Route path="/add-product" component={AddProduct} />
          <Route path="/edit-product/:id" component={EditProduct} />
          <Route path="/vendor-products" component={VendorProducts} />
          <Route path="/vendor-orders" component={VendorOrders} />
          <Route path="/featured-products" component={FeaturedProducts} />
          <Route path="/all-categories" component={AllCategories} />
          <Route path="/categories" component={AllCategories} />
          <Route path="/marketplace" component={Marketplace} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/order-confirmation" component={OrderConfirmation} />
          <Route path="/login-test" component={LoginTest} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>
          <CartSyncHandler />
          <Toaster />
          <Router />
        </CartProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
