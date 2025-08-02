import { useState } from "react";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BookOpen, 
  TrendingUp, 
  Camera, 
  DollarSign,
  Users,
  Truck,
  Star,
  Calendar,
  BarChart3,
  Target,
  Lightbulb,
  Download,
  Play,
  FileText,
  Clock,
  CheckCircle,
  ArrowRight
} from "lucide-react";

export default function SellerResources() {
  const [activeCategory, setActiveCategory] = useState("getting-started");

  const resourceCategories = [
    {
      id: "getting-started",
      name: "Getting Started",
      icon: BookOpen,
      description: "Essential guides for new vendors"
    },
    {
      id: "marketing",
      name: "Marketing & Sales",
      icon: TrendingUp,
      description: "Grow your business and attract customers"
    },
    {
      id: "best-practices",
      name: "Best Practices",
      icon: Star,
      description: "Tips from successful vendors"
    },
    {
      id: "analytics",
      name: "Analytics & Growth",
      icon: BarChart3,
      description: "Track performance and optimize"
    }
  ];

  const resources = {
    "getting-started": [
      {
        title: "Vendor Onboarding Checklist",
        description: "Complete step-by-step guide to setting up your vendor account",
        type: "PDF Guide",
        duration: "15 min read",
        difficulty: "Beginner",
        topics: ["Account Setup", "Profile Optimization", "First Listing"]
      },
      {
        title: "Product Photography Guide",
        description: "How to take stunning photos that sell your fresh produce",
        type: "Video Tutorial",
        duration: "12 min watch",
        difficulty: "Beginner",
        topics: ["Lighting", "Composition", "Editing"]
      },
      {
        title: "Writing Compelling Product Descriptions",
        description: "Craft descriptions that highlight quality and freshness",
        type: "Article",
        duration: "8 min read",
        difficulty: "Beginner",
        topics: ["SEO", "Keywords", "Customer Psychology"]
      },
      {
        title: "Setting Competitive Prices",
        description: "Price your products for profitability and market competitiveness",
        type: "Calculator Tool",
        duration: "10 min",
        difficulty: "Intermediate",
        topics: ["Cost Analysis", "Market Research", "Profit Margins"]
      }
    ],
    "marketing": [
      {
        title: "Seasonal Marketing Strategies",
        description: "Leverage seasonal demand to boost your sales",
        type: "Guide",
        duration: "20 min read",
        difficulty: "Intermediate",
        topics: ["Seasonal Planning", "Promotions", "Customer Retention"]
      },
      {
        title: "Building Customer Relationships",
        description: "Turn one-time buyers into loyal customers",
        type: "Webinar",
        duration: "45 min watch",
        difficulty: "Intermediate",
        topics: ["Communication", "Follow-up", "Loyalty Programs"]
      },
      {
        title: "Social Media for Fruit Vendors",
        description: "Use social platforms to showcase your produce",
        type: "Video Series",
        duration: "30 min total",
        difficulty: "Beginner",
        topics: ["Instagram", "Facebook", "Content Planning"]
      },
      {
        title: "Email Marketing Templates",
        description: "Ready-to-use templates for customer communication",
        type: "Templates",
        duration: "5 min setup",
        difficulty: "Beginner",
        topics: ["Welcome Series", "Newsletters", "Promotions"]
      }
    ],
    "best-practices": [
      {
        title: "Quality Control Standards",
        description: "Maintain consistent quality that customers trust",
        type: "Checklist",
        duration: "10 min read",
        difficulty: "Intermediate",
        topics: ["Inspection", "Storage", "Handling"]
      },
      {
        title: "Customer Service Excellence",
        description: "Handle inquiries and complaints professionally",
        type: "Guide",
        duration: "15 min read",
        difficulty: "Intermediate",
        topics: ["Communication", "Problem Solving", "Follow-up"]
      },
      {
        title: "Inventory Management",
        description: "Track stock levels and reduce waste",
        type: "Spreadsheet Tool",
        duration: "Setup varies",
        difficulty: "Advanced",
        topics: ["Forecasting", "Rotation", "Loss Prevention"]
      },
      {
        title: "Delivery & Pickup Optimization",
        description: "Streamline your fulfillment process",
        type: "Video Tutorial",
        duration: "18 min watch",
        difficulty: "Intermediate",
        topics: ["Route Planning", "Packaging", "Customer Experience"]
      }
    ],
    "analytics": [
      {
        title: "Understanding Your Dashboard",
        description: "Make sense of your vendor analytics",
        type: "Interactive Tour",
        duration: "10 min",
        difficulty: "Beginner",
        topics: ["Metrics", "Reports", "Insights"]
      },
      {
        title: "Sales Performance Analysis",
        description: "Identify trends and opportunities in your data",
        type: "Guide",
        duration: "25 min read",
        difficulty: "Advanced",
        topics: ["KPIs", "Trends", "Optimization"]
      },
      {
        title: "Customer Behavior Insights",
        description: "Understand what drives your customers' purchases",
        type: "Case Study",
        duration: "15 min read",
        difficulty: "Intermediate",
        topics: ["Analytics", "Patterns", "Personalization"]
      },
      {
        title: "Growth Planning Worksheet",
        description: "Plan your business expansion systematically",
        type: "Worksheet",
        duration: "30 min",
        difficulty: "Advanced",
        topics: ["Strategy", "Goals", "Metrics"]
      }
    ]
  };

  const successStories = [
    {
      name: "Green Valley Farms",
      improvement: "300% increase in sales",
      story: "By optimizing product photos and descriptions, Green Valley Farms tripled their monthly sales within 3 months.",
      strategy: "Professional photography + SEO optimization"
    },
    {
      name: "Sunny Orchards",
      improvement: "95% customer retention",
      story: "Built strong customer relationships through personalized service and seasonal communication strategies.",
      strategy: "Email marketing + customer service excellence"
    },
    {
      name: "Berry Fresh Co.",
      improvement: "50% reduction in waste",
      story: "Implemented inventory management best practices to minimize spoilage and maximize profits.",
      strategy: "Inventory optimization + demand forecasting"
    }
  ];

  const webinars = [
    {
      title: "Mastering Seasonal Sales",
      date: "February 15, 2025",
      time: "2:00 PM EST",
      presenter: "Sarah Chen, FruitVend Expert",
      topics: ["Spring preparation", "Marketing calendar", "Inventory planning"]
    },
    {
      title: "Customer Retention Strategies",
      date: "February 22, 2025",
      time: "1:00 PM EST",
      presenter: "Mike Rodriguez, Growth Specialist",
      topics: ["Loyalty programs", "Communication tips", "Upselling techniques"]
    },
    {
      title: "Analytics Deep Dive",
      date: "March 1, 2025",
      time: "3:00 PM EST",
      presenter: "Lisa Park, Data Analyst",
      topics: ["KPI tracking", "Performance optimization", "Growth insights"]
    }
  ];

  const getResourceIcon = (type: string) => {
    switch (type) {
      case "PDF Guide":
      case "Guide":
        return FileText;
      case "Video Tutorial":
      case "Video Series":
      case "Webinar":
        return Play;
      case "Article":
        return BookOpen;
      case "Calculator Tool":
      case "Spreadsheet Tool":
      case "Worksheet":
        return BarChart3;
      case "Templates":
        return Download;
      case "Interactive Tour":
        return Target;
      case "Checklist":
        return CheckCircle;
      case "Case Study":
        return TrendingUp;
      default:
        return FileText;
    }
  };

  const handleAccessResource = (resource: any) => {
    // For demo purposes, show different actions based on resource type
    switch (resource.type) {
      case "PDF Guide":
      case "Guide":
      case "Checklist":
        // Simulate downloading a PDF
        window.open(`#download-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
        break;
      case "Video Tutorial":
      case "Video Series":
        // Simulate opening a video player
        window.open(`#watch-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
        break;
      case "Calculator Tool":
      case "Spreadsheet Tool":
      case "Worksheet":
        // Simulate opening an interactive tool
        window.open(`#tool-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
        break;
      case "Article":
      case "Case Study":
        // Simulate opening an article
        window.open(`#read-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
        break;
      case "Templates":
        // Simulate downloading templates
        window.open(`#templates-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
        break;
      case "Interactive Tour":
        // Simulate starting an interactive tour
        alert(`Starting interactive tour: ${resource.title}`);
        break;
      case "Webinar":
        // Simulate registering for webinar
        alert(`Registering for webinar: ${resource.title}`);
        break;
      default:
        // Default action
        window.open(`#resource-${resource.title.toLowerCase().replace(/\s+/g, '-')}`, '_blank');
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Beginner":
        return "bg-green-100 text-green-800";
      case "Intermediate":
        return "bg-yellow-100 text-yellow-800";
      case "Advanced":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Seller Resources
          </h1>
          <p className="text-xl text-gray-700 mb-8">
            Everything you need to succeed as a vendor on FruitVend
          </p>
          <div className="flex justify-center space-x-4">
            <Button className="bg-white text-fresh-green hover:bg-gray-50">
              Browse All Resources
            </Button>
            <Button variant="outline" className="border-white text-gray-900 hover:bg-white/10">
              Join Live Webinar
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Resource Categories */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Resource Categories</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {resourceCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Card 
                  key={category.id}
                  className={`cursor-pointer transition-all ${
                    activeCategory === category.id 
                      ? "ring-2 ring-fresh-green shadow-lg" 
                      : "hover:shadow-lg"
                  }`}
                  onClick={() => setActiveCategory(category.id)}
                >
                  <CardContent className="p-6 text-center">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4 ${
                      activeCategory === category.id 
                        ? "bg-fresh-green text-white" 
                        : "bg-fresh-green/10 text-fresh-green"
                    }`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{category.name}</h3>
                    <p className="text-sm text-gray-600">{category.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Resource List */}
        <section className="mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {resources[activeCategory as keyof typeof resources]?.map((resource, index) => {
              const Icon = getResourceIcon(resource.type);
              return (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-fresh-green/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Icon className="h-6 w-6 text-fresh-green" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{resource.title}</h3>
                          <Badge className={getDifficultyColor(resource.difficulty)}>
                            {resource.difficulty}
                          </Badge>
                        </div>
                        <p className="text-gray-600 mb-3">{resource.description}</p>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {resource.duration}
                          </div>
                          <Badge variant="outline">{resource.type}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {resource.topics.map((topic, topicIndex) => (
                            <Badge key={topicIndex} variant="secondary" className="text-xs">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                        <Button 
                          className="w-full bg-fresh-green hover:bg-deep-green"
                          onClick={() => handleAccessResource(resource)}
                        >
                          Access Resource
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Success Stories */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Vendor Success Stories</h2>
            <div className="space-y-6">
              {successStories.map((story, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{story.name}</h3>
                        <div className="text-fresh-green font-medium mb-2">{story.improvement}</div>
                        <p className="text-gray-600 mb-3">{story.story}</p>
                        <Badge variant="outline" className="text-xs">
                          {story.strategy}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Upcoming Webinars */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Upcoming Webinars</h2>
            <div className="space-y-6">
              {webinars.map((webinar, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <h3 className="font-semibold text-gray-900">{webinar.title}</h3>
                      <Badge className="bg-orange-100 text-orange-800">Live</Badge>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        {webinar.date} at {webinar.time}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-2" />
                        {webinar.presenter}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {webinar.topics.map((topic, topicIndex) => (
                        <Badge key={topicIndex} variant="secondary" className="text-xs">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                    <Button className="w-full bg-fresh-green hover:bg-deep-green">
                      Register Now
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>

        {/* Additional Support */}
        <section className="mt-16">
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="p-8 text-center">
              <Lightbulb className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Need Personal Guidance?</h2>
              <p className="text-gray-600 mb-6">
                Our vendor success team is here to help you grow your business. Schedule a one-on-one consultation
                to discuss your specific goals and challenges.
              </p>
              <div className="flex justify-center space-x-4">
                <Link href="/vendor-support">
                  <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                    Contact Support
                  </Button>
                </Link>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Schedule Consultation
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>

      <Footer />
    </div>
  );
}