import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useLocalCart } from "@/hooks/useLocalCart";
import { useGlobalCart } from "@/hooks/useGlobalCart";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Apple, MapPin, ShoppingCart, Menu, X, Settings, ChevronDown, LogOut } from "lucide-react";

export default function Navigation() {
  const [location] = useLocation();
  const { user, isAuthenticated, isAdmin, isVendor } = useAuth();
  
  // Also check if user has vendor profile for navigation
  const { data: userVendor } = useQuery({
    queryKey: ["/api/vendors/by-user", user?.id],
    enabled: !!user?.id,
  });
  // Use global cart hooks
  const { getCartCount } = useLocalCart();
  const { openCart } = useGlobalCart();
  
  // Get server cart for authenticated users
  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
    enabled: !!user?.id,
  });
  
  const serverCartCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) : 0;
  const itemCount = user ? serverCartCount : getCartCount();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toast } = useToast();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const navItems = [
    { path: "/", label: "Marketplace", key: "marketplace" },
    { path: "/vendors", label: "Find Vendors", key: "vendors" },
    { path: "/team", label: "Team Workspace", key: "team" },
    { path: "/orders", label: "My Orders", key: "orders" },
  ];

  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  // Always show navigation to display cart for unauthenticated users too
  // Only hide main navigation items for unauthenticated users, but show cart
  const showMainNav = isAuthenticated;

  return (
    <nav className="bg-white/95 backdrop-blur-sm shadow-sm border-b border-green-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex-shrink-0 flex items-center">
              <Apple className="h-8 w-8 text-fresh-green mr-2" />
              <span className="font-bold text-xl text-gray-900">FruitVend</span>
            </Link>
            
            {/* Desktop Navigation - Only show for authenticated users */}
            {showMainNav && (
              <div className="hidden md:ml-8 md:flex md:space-x-8 md:items-center">
                {navItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.path}
                    className={`px-3 py-2 text-sm font-medium transition-colors ${
                      isActive(item.path)
                        ? "text-fresh-green border-b-2 border-fresh-green"
                        : "text-gray-500 hover:text-fresh-green"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                
                {/* Role-Based Menu */}
                {(isVendor || isAdmin || userVendor) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        className={`px-3 py-2 text-sm font-medium transition-colors ${
                          (location.includes('/vendor-dashboard') || location.includes('/fee-management') || location.includes('/subscription')) 
                            ? "text-fresh-green border-b-2 border-fresh-green" : "text-gray-500 hover:text-fresh-green"
                        }`}
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        {isAdmin ? "Admin" : "Vendor"}
                        <ChevronDown className="h-3 w-3 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {(isVendor || userVendor) && (
                        <>
                          <DropdownMenuItem asChild>
                            <Link href="/vendor-dashboard" className="flex items-center w-full">
                              <Settings className="h-4 w-4 mr-2" />
                              Vendor Dashboard
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href="/subscription" className="flex items-center w-full">
                              <Settings className="h-4 w-4 mr-2" />
                              Subscription
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}
                      {isAdmin && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href="/fee-management" className="flex items-center w-full">
                              <Settings className="h-4 w-4 mr-2" />
                              Fee Management
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Location Display - Only for authenticated users */}
            {isAuthenticated && (
              <Button
                variant="ghost"
                size="sm"
                className="hidden md:flex items-center text-sm text-gray-600 hover:text-fresh-green"
                onClick={() => {
                  const location = prompt("Enter your location:", user?.location || "");
                  if (location) {
                    // TODO: Update user location via API
                    toast({ title: "Location updated", description: `Location set to: ${location}` });
                  }
                }}
              >
                <MapPin className="h-4 w-4 text-fresh-green mr-1" />
                <span>{user?.location || "Set Location"}</span>
              </Button>
            )}
            
            {/* Cart Button */}
            <Button
              variant="ghost"
              size="sm"
              className="relative p-2"
              onClick={openCart}
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-fruit-red text-white text-xs">
                  {itemCount}
                </Badge>
              )}
            </Button>
            
            {/* Profile & Logout - Only for authenticated users */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="flex items-center space-x-2">
                      {user?.profileImageUrl && (
                        <img
                          src={user.profileImageUrl}
                          alt="Profile"
                          className="h-6 w-6 rounded-full object-cover"
                        />
                      )}
                      <div className="hidden md:block">
                        <span className="text-sm text-gray-600">
                          {user?.firstName || user?.email}
                        </span>
                      </div>
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link href="/user-settings" className="flex items-center w-full">
                        <Settings className="h-4 w-4 mr-2" />
                        Account Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = "/api/login"}
                className="text-fresh-green border-fresh-green hover:bg-fresh-green hover:text-white"
              >
                Sign In
              </Button>
            )}
            
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        
        {/* Mobile Navigation - Only for authenticated users */}
        {mobileMenuOpen && showMainNav && (
          <div className="md:hidden border-t">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.path}
                  className={`block px-3 py-2 text-base font-medium transition-colors ${
                    isActive(item.path)
                      ? "text-fresh-green bg-gray-50"
                      : "text-gray-500 hover:text-fresh-green hover:bg-gray-50"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}