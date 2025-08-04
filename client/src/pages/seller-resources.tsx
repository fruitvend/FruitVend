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
        description: "Complete step-by-step guide to setting up your vendor account and making your first sale",
        type: "PDF Guide",
        duration: "15 min read",
        difficulty: "Beginner",
        topics: ["Account Setup", "Profile Optimization", "First Listing", "Payment Setup"],
        content: "A comprehensive 20-point checklist covering: account verification, tax information, business license upload, profile photo optimization, bio writing, product category selection, inventory setup, pricing strategy, shipping zones, and payment methods.",
        keyBenefits: ["Complete account setup in one session", "Avoid common setup mistakes", "Get approved faster", "Start selling within 24 hours"]
      },
      {
        title: "Product Photography Guide",
        description: "Professional techniques to make your fresh produce irresistible to customers",
        type: "Video Tutorial",
        duration: "12 min watch",
        difficulty: "Beginner",
        topics: ["Natural Lighting", "Composition Rules", "Mobile Editing", "Consistency"],
        content: "Learn the 5-2-1 rule for produce photography: 5 angles, 2 lighting setups, 1 consistent style. Includes smartphone photography tips, free editing apps recommendations, and seasonal styling techniques.",
        keyBenefits: ["Increase click-through rates by 60%", "Professional photos with just a smartphone", "Seasonal styling techniques", "Batch photography workflows"]
      },
      {
        title: "Writing Compelling Product Descriptions",
        description: "Turn browsers into buyers with descriptions that emphasize freshness and quality",
        type: "Interactive Guide",
        duration: "8 min read",
        difficulty: "Beginner",
        topics: ["Sensory Language", "Freshness Indicators", "Storage Tips", "Usage Suggestions"],
        content: "Master the FRESH framework: Flavor profile, Ripeness indicators, Experience benefits, Storage instructions, Health benefits. Includes 50+ power words for produce descriptions and customer psychology insights.",
        keyBenefits: ["Templates for every fruit and vegetable", "Increase conversion rates", "Reduce customer questions", "Build trust through transparency"]
      },
      {
        title: "Pricing Strategy Calculator",
        description: "Data-driven pricing tool that maximizes profit while staying competitive",
        type: "Calculator Tool",
        duration: "10 min",
        difficulty: "Intermediate",
        topics: ["Cost Analysis", "Competition Research", "Seasonal Adjustments", "Profit Optimization"],
        content: "Interactive calculator considering: production costs, platform fees, competitor prices, seasonal demand, quality premium, and local market conditions. Includes dynamic pricing recommendations.",
        keyBenefits: ["Optimal pricing recommendations", "Profit margin tracking", "Competitive analysis", "Seasonal price adjustments"]
      },
      {
        title: "First Week Action Plan",
        description: "Day-by-day guide to launch your vendor business successfully",
        type: "Worksheet",
        duration: "7 days",
        difficulty: "Beginner",
        topics: ["Daily Tasks", "Goal Setting", "Performance Tracking", "Customer Outreach"],
        content: "7-day structured plan with specific daily goals: Day 1 - Profile completion, Day 2 - First 5 listings, Day 3 - Photography session, Day 4 - Marketing setup, Day 5 - Inventory organization, Day 6 - Customer service prep, Day 7 - Performance review.",
        keyBenefits: ["Clear daily objectives", "Quick momentum building", "Structured approach", "Measurable progress tracking"]
      }
    ],
    "marketing": [
      {
        title: "Seasonal Marketing Calendar",
        description: "Month-by-month marketing strategies aligned with produce seasons",
        type: "Guide",
        duration: "20 min read",
        difficulty: "Intermediate",
        topics: ["Spring Launch", "Summer Peak", "Fall Harvest", "Winter Preservation"],
        content: "Complete 12-month marketing calendar with specific campaigns: Spring greens promotion (March-May), summer fruit festivals (June-August), autumn harvest celebration (September-November), winter citrus focus (December-February). Includes promotional templates and timing strategies.",
        keyBenefits: ["Year-round marketing strategy", "Seasonal promotion ideas", "Timing optimization", "Revenue planning tools"]
      },
      {
        title: "Customer Loyalty System",
        description: "Build a community of repeat customers who choose you first",
        type: "Implementation Guide",
        duration: "45 min setup",
        difficulty: "Intermediate",
        topics: ["Reward Programs", "Personal Touch", "Communication Frequency", "Exclusive Offers"],
        content: "Step-by-step system for creating customer loyalty including: VIP customer identification, personalized follow-up messages, seasonal gift programs, early access to new products, referral rewards, and birthday discounts.",
        keyBenefits: ["Increase repeat purchases by 40%", "Higher average order value", "Word-of-mouth marketing", "Predictable revenue stream"]
      },
      {
        title: "Social Media Content Planner",
        description: "30-day content calendar with ready-to-post ideas for fresh produce vendors",
        type: "Content Templates",
        duration: "30 min setup",
        difficulty: "Beginner",
        topics: ["Instagram Stories", "Facebook Posts", "Seasonal Content", "Behind-the-Scenes"],
        content: "30 days of social media content including: farm-to-table stories, recipe suggestions, storage tips, seasonal highlights, customer testimonials, behind-the-scenes content, and educational posts about nutrition and freshness.",
        keyBenefits: ["Consistent posting schedule", "Engagement-ready content", "Brand building", "Customer education"]
      },
      {
        title: "Email Marketing Automation",
        description: "Complete email sequences that nurture customers from first purchase to loyalty",
        type: "Email Templates",
        duration: "15 min setup",
        difficulty: "Beginner",
        topics: ["Welcome Series", "Seasonal Newsletters", "Reorder Reminders", "Special Offers"],
        content: "6 pre-written email sequences: Welcome series (3 emails), seasonal newsletters (12 templates), reorder reminders, special occasion offers, harvest updates, and recipe collections. All templates optimized for mobile and include personalization tags.",
        keyBenefits: ["Automated customer communication", "Professional email design", "Increased repeat orders", "Time-saving templates"]
      },
      {
        title: "Local Community Outreach",
        description: "Strategies to become the go-to vendor in your neighborhood",
        type: "Action Plan",
        duration: "Ongoing",
        difficulty: "Intermediate",
        topics: ["Farmers Markets", "Community Events", "School Programs", "Restaurant Partnerships"],
        content: "Comprehensive community engagement strategy including: farmers market participation guide, school nutrition program partnerships, restaurant supplier relationships, community event sponsorships, and local media outreach.",
        keyBenefits: ["Local market dominance", "Community reputation", "Bulk order opportunities", "Steady customer base"]
      }
    ],
    "best-practices": [
      {
        title: "Quality Control Standards",
        description: "Comprehensive quality systems that ensure customer satisfaction and reduce returns",
        type: "Quality Manual",
        duration: "25 min read",
        difficulty: "Intermediate",
        topics: ["Inspection Protocols", "Storage Standards", "Handling Procedures", "Freshness Tracking"],
        content: "Professional quality control system covering: daily inspection checklists, proper storage temperatures and humidity, handling procedures to prevent bruising, freshness dating systems, quality grading standards, and rejection criteria. Includes printable quality control forms.",
        keyBenefits: ["Reduce returns by 75%", "Increase customer trust", "Consistent product quality", "Professional operation standards"]
      },
      {
        title: "Customer Service Excellence",
        description: "Transform every customer interaction into a loyalty-building opportunity",
        type: "Service Playbook",
        duration: "30 min read",
        difficulty: "Intermediate",
        topics: ["Response Time Standards", "Problem Resolution", "Proactive Communication", "Service Recovery"],
        content: "Complete customer service system including: 2-hour response time standards, problem resolution flowcharts, proactive communication templates, service recovery procedures, complaint handling scripts, and customer satisfaction tracking methods.",
        keyBenefits: ["Higher customer ratings", "Faster problem resolution", "Reduced service issues", "Improved vendor reputation"]
      },
      {
        title: "Smart Inventory Management",
        description: "Reduce waste by 50% while never running out of popular items",
        type: "Inventory System",
        duration: "2 hours setup",
        difficulty: "Advanced",
        topics: ["Demand Forecasting", "FIFO Rotation", "Waste Tracking", "Automated Reordering"],
        content: "Advanced inventory management system with: demand forecasting based on historical data, FIFO rotation tracking, waste analysis reports, automated low-stock alerts, seasonal inventory planning, and profit optimization tools. Includes Excel templates and mobile tracking apps.",
        keyBenefits: ["50% waste reduction", "Optimal stock levels", "Automated tracking", "Profit maximization"]
      },
      {
        title: "Efficient Fulfillment System",
        description: "Deliver perfect orders every time with optimized packaging and routing",
        type: "Operations Guide",
        duration: "45 min implementation",
        difficulty: "Intermediate",
        topics: ["Order Processing", "Packaging Standards", "Route Optimization", "Delivery Tracking"],
        content: "Complete fulfillment system covering: order processing workflows, protective packaging methods for each produce type, route optimization for multiple deliveries, delivery time windows, order tracking system, and customer notification protocols.",
        keyBenefits: ["Faster order processing", "Reduced damage rates", "Optimized delivery routes", "Professional presentation"]
      },
      {
        title: "Food Safety Compliance",
        description: "Meet all food safety requirements and protect your business with proper procedures",
        type: "Compliance Guide",
        duration: "1 hour study",
        difficulty: "Advanced",
        topics: ["HACCP Principles", "Temperature Control", "Sanitation Procedures", "Documentation"],
        content: "Comprehensive food safety program including: HACCP implementation for fresh produce, temperature monitoring systems, sanitation procedures, employee training materials, inspection preparation checklists, and legal compliance documentation.",
        keyBenefits: ["Regulatory compliance", "Risk reduction", "Professional credibility", "Customer confidence"]
      }
    ],
    "analytics": [
      {
        title: "Vendor Dashboard Mastery",
        description: "Complete guide to understanding and acting on your performance metrics",
        type: "Interactive Tutorial",
        duration: "15 min",
        difficulty: "Beginner",
        topics: ["Key Metrics", "Report Reading", "Action Items", "Goal Setting"],
        content: "Interactive walkthrough of your vendor dashboard covering: sales trends interpretation, customer acquisition metrics, product performance rankings, seasonal patterns, profit margin analysis, and conversion rate optimization. Includes metric definitions and benchmark comparisons.",
        keyBenefits: ["Data-driven decisions", "Performance optimization", "Competitive benchmarking", "Growth identification"]
      },
      {
        title: "Advanced Sales Analytics",
        description: "Deep-dive analysis techniques to maximize revenue and identify growth opportunities",
        type: "Analytics Masterclass",
        duration: "45 min training",
        difficulty: "Advanced",
        topics: ["Revenue Analysis", "Customer Segmentation", "Product Performance", "Market Trends"],
        content: "Advanced analytics training covering: revenue trend analysis, customer lifetime value calculation, product profitability analysis, seasonal demand forecasting, market share assessment, and competitive positioning strategies. Includes Excel templates and analysis tools.",
        keyBenefits: ["Revenue optimization", "Strategic insights", "Predictive planning", "Competitive advantage"]
      },
      {
        title: "Customer Behavior Analysis",
        description: "Understand purchasing patterns to predict demand and personalize offerings",
        type: "Data Science Guide",
        duration: "30 min study",
        difficulty: "Intermediate",
        topics: ["Purchase Patterns", "Seasonal Preferences", "Loyalty Indicators", "Churn Prevention"],
        content: "Customer analytics system including: purchase pattern recognition, seasonal preference mapping, loyalty score calculation, churn risk identification, personalization strategies, and retention campaign development. Includes customer segmentation templates.",
        keyBenefits: ["Personalized marketing", "Churn reduction", "Loyalty improvement", "Revenue per customer increase"]
      },
      {
        title: "Business Growth Planner",
        description: "Strategic planning tool for scaling your vendor business to the next level",
        type: "Strategic Worksheet",
        duration: "2 hours planning",
        difficulty: "Advanced",
        topics: ["Growth Strategy", "Resource Planning", "Market Expansion", "Goal Setting"],
        content: "Comprehensive business planning system including: SWOT analysis for vendors, market opportunity assessment, resource requirement planning, growth timeline development, risk assessment matrix, and milestone tracking system. Includes financial projection templates.",
        keyBenefits: ["Strategic growth planning", "Resource optimization", "Risk management", "Goal achievement tracking"]
      },
      {
        title: "Weekly Performance Review",
        description: "Simple 10-minute weekly routine to track progress and identify improvement opportunities",
        type: "Review Template",
        duration: "10 min weekly",
        difficulty: "Beginner",
        topics: ["Weekly Metrics", "Performance Tracking", "Action Planning", "Goal Adjustment"],
        content: "Streamlined weekly review process covering: key performance indicators tracking, goal progress assessment, challenge identification, opportunity spotting, action item prioritization, and next week planning. Includes printable review templates.",
        keyBenefits: ["Consistent progress tracking", "Quick problem identification", "Continuous improvement", "Goal achievement"]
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
                        
                        {/* Resource Content Preview */}
                        {(resource as any).content && (
                          <div className="bg-gray-50 rounded-lg p-3 mb-4">
                            <p className="text-sm text-gray-700 leading-relaxed">
                              {(resource as any).content.length > 150 
                                ? `${(resource as any).content.substring(0, 150)}...` 
                                : (resource as any).content}
                            </p>
                          </div>
                        )}

                        {/* Key Benefits */}
                        {(resource as any).keyBenefits && (
                          <div className="mb-4">
                            <h4 className="text-sm font-semibold text-gray-900 mb-2">Key Benefits:</h4>
                            <ul className="space-y-1">
                              {(resource as any).keyBenefits.slice(0, 2).map((benefit: string, benefitIndex: number) => (
                                <li key={benefitIndex} className="text-xs text-gray-600 flex items-start">
                                  <CheckCircle className="h-3 w-3 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                                  {benefit}
                                </li>
                              ))}
                              {(resource as any).keyBenefits.length > 2 && (
                                <li className="text-xs text-gray-500 italic">
                                  +{(resource as any).keyBenefits.length - 2} more benefits
                                </li>
                              )}
                            </ul>
                          </div>
                        )}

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