import { useState } from "react";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, 
  Phone, 
  Mail, 
  Clock, 
  HelpCircle,
  FileText,
  DollarSign,
  Truck,
  Users,
  Shield,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import LiveChat from "@/components/live-chat";

export default function VendorSupport() {
  const { toast } = useToast();
  const [supportForm, setSupportForm] = useState({
    name: "",
    email: "",
    category: "",
    subject: "",
    message: "",
    priority: "medium"
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Create mailto link for support email
    const subject = encodeURIComponent(`[${supportForm.category.toUpperCase()}] ${supportForm.subject}`);
    const body = encodeURIComponent(`
Name: ${supportForm.name}
Email: ${supportForm.email}
Priority: ${supportForm.priority}
Category: ${supportForm.category}

Message:
${supportForm.message}

---
Sent from FruitVend Vendor Support Form
    `);
    
    window.location.href = `mailto:fruitvend123@gmail.com?subject=${subject}&body=${body}`;
    
    toast({
      title: "Support Email Created",
      description: "Your email client will open with the support request. Send it to complete your request.",
    });
    
    setSupportForm({
      name: "",
      email: "",
      category: "",
      subject: "",
      message: "",
      priority: "medium"
    });
  };

  const faqItems = [
    {
      question: "How do I get paid for my sales?",
      answer: "Payments are processed automatically and deposited to your bank account within 2-3 business days after a successful order. You can track all your earnings in the vendor dashboard."
    },
    {
      question: "What are the fees for selling on FruitVend?",
      answer: "Our standard transaction fee is 2.9% + $0.30 per transaction. Premium subscription plans offer reduced rates. View detailed fee structures in your dashboard or our fee management section."
    },
    {
      question: "How do I update my product listings?",
      answer: "Log into your vendor dashboard and navigate to 'Products'. You can add, edit, or remove products at any time. Changes are reflected immediately on the marketplace."
    },
    {
      question: "Can I offer both pickup and delivery?",
      answer: "Yes! You can enable both pickup and delivery options in your vendor settings. Set your own delivery radius and fees to best serve your customers."
    },
    {
      question: "How do I handle customer disputes?",
      answer: "Contact our support team immediately at fruitvend123@gmail.com. We'll help mediate and resolve issues fairly for both parties."
    },
    {
      question: "What if I need to cancel or modify an order?",
      answer: "Orders can be modified or cancelled within 30 minutes of placement. After that, contact the customer directly or reach out to our support team for assistance."
    },
    {
      question: "How do I improve my vendor rating?",
      answer: "Maintain high-quality products, accurate descriptions, timely fulfillment, and excellent customer service. Respond promptly to customer messages and address any issues professionally."
    },
    {
      question: "Can I run promotions or discounts?",
      answer: "Yes! Use the promotions section in your dashboard to create seasonal discounts, bulk pricing, or special offers to attract more customers."
    }
  ];

  const supportChannels = [
    {
      icon: MessageCircle,
      title: "Live Chat",
      description: "Get instant help from our support team",
      availability: "Mon-Fri 9AM-6PM EST",
      action: "Start Chat",
      bgColor: "bg-blue-50",
      iconColor: "text-blue-600"
    },
    {
      icon: Mail,
      title: "Email Support",
      description: "Send us detailed questions or issues",
      availability: "Response within 24 hours",
      action: "Send Email",
      bgColor: "bg-green-50",
      iconColor: "text-green-600"
    },
    {
      icon: Phone,
      title: "Phone Support",
      description: "Speak directly with our vendor specialists",
      availability: "Mon-Fri 10AM-5PM EST",
      action: "Call (555) 789-0123",
      bgColor: "bg-orange-50",
      iconColor: "text-orange-600"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Vendor Support Center
          </h1>
          <p className="text-xl text-gray-700 mb-8">
            Get the help you need to succeed on FruitVend
          </p>
          <div className="flex justify-center space-x-4">
            <Button className="bg-white text-fresh-green hover:bg-gray-50">
              Browse Help Articles
            </Button>
            <Button 
              variant="outline" 
              className="border-white text-gray-900 hover:bg-white/10"
              onClick={() => window.location.href = "mailto:fruitvend123@gmail.com?subject=Vendor Support Request"}
            >
              Contact Support
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Quick Links */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Quick Help</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Link href="/vendor-dashboard">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Users className="h-8 w-8 text-fresh-green mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Vendor Dashboard</h3>
                  <p className="text-sm text-gray-600">Manage your business</p>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/fee-management">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <DollarSign className="h-8 w-8 text-fresh-green mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Fee Structure</h3>
                  <p className="text-sm text-gray-600">View pricing details</p>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/subscription">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Shield className="h-8 w-8 text-fresh-green mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Subscriptions</h3>
                  <p className="text-sm text-gray-600">Upgrade your plan</p>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/seller-resources">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <FileText className="h-8 w-8 text-fresh-green mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Resources</h3>
                  <p className="text-sm text-gray-600">Guides and tips</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </section>

        {/* Support Channels */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Get Support</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {supportChannels.map((channel, index) => {
              const Icon = channel.icon;
              return (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 ${channel.bgColor} rounded-lg flex items-center justify-center mb-4`}>
                      <Icon className={`h-6 w-6 ${channel.iconColor}`} />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{channel.title}</h3>
                    <p className="text-gray-600 mb-3">{channel.description}</p>
                    <div className="flex items-center text-sm text-gray-500 mb-4">
                      <Clock className="h-4 w-4 mr-1" />
                      {channel.availability}
                    </div>
                    <Button 
                      className="w-full bg-fresh-green hover:bg-deep-green"
                      onClick={() => {
                        if (channel.title === "Email Support") {
                          window.location.href = "mailto:fruitvend123@gmail.com?subject=Vendor Support Request";
                        } else if (channel.title === "Phone Support") {
                          window.location.href = "tel:+15557890123";
                        } else {
                          // Live chat is now functional
                          toast({
                            title: "Live Chat",
                            description: "Starting live chat session...",
                          });
                        }
                      }}
                    >
                      {channel.action}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Form */}
          <section>
            <Card>
              <CardHeader>
                <CardTitle>Submit a Support Request</CardTitle>
                <p className="text-gray-600">
                  Can't find what you're looking for? Send us a message and we'll help you out.
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={supportForm.name}
                        onChange={(e) => setSupportForm({...supportForm, name: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={supportForm.email}
                        onChange={(e) => setSupportForm({...supportForm, email: e.target.value})}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Select value={supportForm.category} onValueChange={(value) => setSupportForm({...supportForm, category: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="account">Account Issues</SelectItem>
                          <SelectItem value="payments">Payments & Billing</SelectItem>
                          <SelectItem value="products">Product Management</SelectItem>
                          <SelectItem value="orders">Order Management</SelectItem>
                          <SelectItem value="technical">Technical Issues</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="priority">Priority</Label>
                      <Select value={supportForm.priority} onValueChange={(value) => setSupportForm({...supportForm, priority: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      value={supportForm.subject}
                      onChange={(e) => setSupportForm({...supportForm, subject: e.target.value})}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      rows={5}
                      value={supportForm.message}
                      onChange={(e) => setSupportForm({...supportForm, message: e.target.value})}
                      placeholder="Please describe your issue in detail..."
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full bg-fresh-green hover:bg-deep-green">
                    Submit Request
                  </Button>
                </form>
              </CardContent>
            </Card>
          </section>

          {/* FAQ Section */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {faqItems.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-4">
                  <AccordionTrigger className="text-left font-medium">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-600 pb-4">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>

            <div className="mt-8">
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-3">
                    <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-blue-900 mb-2">Need More Help?</h3>
                      <p className="text-blue-800 text-sm mb-3">
                        Check out our comprehensive seller resources for detailed guides and best practices.
                      </p>
                      <Link href="/seller-resources">
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                          View Resources
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      </div>

      <LiveChat recipientType="support" />
      <Footer />
    </div>
  );
}