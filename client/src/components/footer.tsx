import { Apple, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

export default function Footer() {
  const [email, setEmail] = useState("");
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useAuth();
  
  // Check if user is a vendor
  const { data: userVendor } = useQuery({
    queryKey: ['/api/vendors/by-user', user?.id],
    enabled: !!user?.id && !userLoading,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    // TODO: Implement newsletter subscription
    toast({
      title: "Subscribed!",
      description: "Thank you for subscribing to our newsletter.",
    });
    setEmail("");
  };

  const handleSocialClick = (platform: string) => {
    console.log(`Navigate to ${platform}`);
    // TODO: Implement social media links
  };

  return (
    <footer className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <div className="flex items-center mb-4">
              <Apple className="h-8 w-8 text-fresh-green mr-2" />
              <span className="font-bold text-xl">FruitVend</span>
            </div>
            <p className="text-gray-300 mb-4">
              Connecting communities with fresh, local fruit growers and vendors. 
              Supporting sustainable agriculture and healthy eating.
            </p>
            <div className="flex space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSocialClick('facebook')}
                className="text-gray-400 hover:text-fresh-green p-2"
              >
                <Facebook className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSocialClick('twitter')}
                className="text-gray-400 hover:text-fresh-green p-2"
              >
                <Twitter className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSocialClick('instagram')}
                className="text-gray-400 hover:text-fresh-green p-2"
              >
                <Instagram className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSocialClick('linkedin')}
                className="text-gray-400 hover:text-fresh-green p-2"
              >
                <Linkedin className="h-5 w-5" />
              </Button>
            </div>
          </div>
          
          {/* Consumer Links */}
          <div>
            <h3 className="font-semibold text-lg mb-4">For Consumers</h3>
            <ul className="space-y-2">
              <li>
                <a href="/vendors" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Find Vendors
                </a>
              </li>
              <li>
                <a href="/" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Browse Products
                </a>
              </li>
              <li>
                <a href="/team" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Team Orders
                </a>
              </li>
              <li>
                <a href="/orders" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Track Orders
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Customer Support
                </a>
              </li>
            </ul>
          </div>
          
          {/* Vendor Links */}
          <div>
            <h3 className="font-semibold text-lg mb-4">For Vendors</h3>
            <ul className="space-y-2">
              {/* Conditional vendor link based on user status */}
              {user && userVendor ? (
                <li>
                  <a href="/vendor-dashboard" className="text-gray-300 hover:text-fresh-green transition-colors">
                    Vendor Dashboard
                  </a>
                </li>
              ) : (
                <li>
                  <a href="/vendor-registration" className="text-gray-300 hover:text-fresh-green transition-colors">
                    Join as Vendor
                  </a>
                </li>
              )}
              <li>
                <a href="/seller-resources" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Seller Resources
                </a>
              </li>
              <li>
                <a href="/fee-management" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Fee Structure
                </a>
              </li>
              <li>
                <a href="/vendor-support" className="text-gray-300 hover:text-fresh-green transition-colors">
                  Vendor Support
                </a>
              </li>
            </ul>
          </div>
          
          {/* Newsletter */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Stay Updated</h3>
            <p className="text-gray-300 mb-4">
              Get the latest news about seasonal fruits and special offers.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="space-y-3">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-fresh-green focus:border-transparent"
              />
              <Button
                type="submit"
                className="w-full bg-fresh-green hover:bg-deep-green text-white"
              >
                Subscribe
              </Button>
            </form>
          </div>
        </div>
        
        <div className="border-t border-gray-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm mb-4 md:mb-0">
              © 2024 FruitVend. All rights reserved.
            </p>
            <div className="flex space-x-6 text-sm">
              <a href="#" className="text-gray-400 hover:text-fresh-green transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="text-gray-400 hover:text-fresh-green transition-colors">
                Terms of Service
              </a>
              <a href="#" className="text-gray-400 hover:text-fresh-green transition-colors">
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
