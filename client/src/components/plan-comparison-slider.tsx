import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Check, Crown, Star, Zap, ArrowLeft, ArrowRight, DollarSign, TrendingUp, Users, BarChart3 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { SubscriptionPlan } from "@shared/schema";

interface PlanComparisonSliderProps {
  plans: SubscriptionPlan[];
  onSelectPlan: (plan: SubscriptionPlan) => void;
  className?: string;
}

const planFeatures = {
  basic: [
    "Up to 10 products",
    "Basic analytics",
    "Standard support",
    "Mobile app access",
    "Basic payment processing"
  ],
  professional: [
    "Up to 100 products",
    "Advanced analytics",
    "Priority support",
    "Mobile app access",
    "Advanced payment processing",
    "Bulk product upload",
    "Custom branding",
    "Sales reporting"
  ],
  premium: [
    "Unlimited products", 
    "Premium analytics dashboard",
    "24/7 priority support",
    "Mobile app access",
    "Premium payment processing",
    "Bulk product upload",
    "Custom branding",
    "Advanced sales reporting",
    "API access",
    "15 free priority listings/month",
    "Custom integrations",
    "White-label options"
  ]
};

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
  if (!planName) {
    return {
      border: 'border-gray-200 dark:border-gray-800',
      accent: 'text-gray-600',
      bg: 'bg-gray-50 dark:bg-gray-950'
    };
  }
  switch (planName.toLowerCase()) {
    case 'basic':
      return {
        border: 'border-blue-200 dark:border-blue-800',
        accent: 'text-blue-600',
        bg: 'bg-blue-50 dark:bg-blue-950'
      };
    case 'professional':
      return {
        border: 'border-green-200 dark:border-green-800',
        accent: 'text-green-600',
        bg: 'bg-green-50 dark:bg-green-950'
      };
    case 'premium':
      return {
        border: 'border-purple-200 dark:border-purple-800',
        accent: 'text-purple-600',
        bg: 'bg-purple-50 dark:bg-purple-950'
      };
    default:
      return {
        border: 'border-gray-200 dark:border-gray-800',
        accent: 'text-gray-600',
        bg: 'bg-gray-50 dark:bg-gray-950'
      };
  }
};

export default function PlanComparisonSlider({ plans, onSelectPlan, className = "" }: PlanComparisonSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(1); // Start with Professional plan
  const [isAnnual, setIsAnnual] = useState(false);
  const [comparisonView, setComparisonView] = useState(false);
  const [animationDirection, setAnimationDirection] = useState<'left' | 'right'>('right');

  // Enhanced debugging and safe sorting
  console.log('=== PLAN SLIDER DEBUG ===');
  console.log('Input plans:', plans);
  console.log('Input plans length:', plans?.length || 0);
  console.log('Input plans type:', typeof plans);
  console.log('Is input array:', Array.isArray(plans));
  
  // Safe sorting with null checks
  const sortedPlans = Array.isArray(plans) 
    ? [...plans].sort((a, b) => Number(a?.price || 0) - Number(b?.price || 0))
    : [];
    
  console.log('Sorted plans:', sortedPlans);
  console.log('Sorted plans length:', sortedPlans.length);
  console.log('=== END SLIDER DEBUG ===');

  const currentPlan = sortedPlans[currentIndex];

  const handleSliderChange = (value: number[]) => {
    const newIndex = value[0];
    setAnimationDirection(newIndex > currentIndex ? 'right' : 'left');
    setCurrentIndex(newIndex);
  };

  const navigatePlan = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && currentIndex > 0) {
      setAnimationDirection('left');
      setCurrentIndex(currentIndex - 1);
    } else if (direction === 'next' && currentIndex < sortedPlans.length - 1) {
      setAnimationDirection('right');
      setCurrentIndex(currentIndex + 1);
    }
  };

  const getPrice = (plan: SubscriptionPlan) => {
    const monthlyPrice = Number(plan?.price || 0);
    return isAnnual ? monthlyPrice * 10 : monthlyPrice; // 20% discount for annual
  };

  const getFeatures = (plan: SubscriptionPlan) => {
    const planName = plan?.name?.toLowerCase() || '';
    return planFeatures[planName as keyof typeof planFeatures] || [];
  };

  const slideVariants = {
    enter: (direction: string) => ({
      x: direction === 'right' ? 300 : -300,
      opacity: 0,
      scale: 0.8
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1
    },
    exit: (direction: string) => ({
      x: direction === 'right' ? -300 : 300,
      opacity: 0,
      scale: 0.8
    })
  };

  if (comparisonView) {
    return (
      <div className={`w-full ${className}`}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Compare All Plans</h2>
          <Button 
            variant="outline" 
            onClick={() => setComparisonView(false)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Slider
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {sortedPlans.map((plan, index) => {
            const colors = getPlanColor(plan?.name);
            const features = getFeatures(plan);
            
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`relative min-h-[500px] flex flex-col ${colors.border} hover:shadow-lg transition-all duration-300`}>
                  {plan?.name?.toLowerCase() === 'professional' && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-3 py-1">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader className={`text-center ${plan?.name?.toLowerCase() === 'professional' ? 'pt-8' : 'pt-6'}`}>
                    <div className={`flex justify-center mb-2 ${colors.accent}`}>
                      {getPlanIcon(plan?.name)}
                    </div>
                    <CardTitle className="text-xl">{plan?.name || 'Unknown Plan'}</CardTitle>
                    <CardDescription className="px-2">{plan?.description || 'No description available'}</CardDescription>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white mt-4">
                      ${getPrice(plan)}
                      <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                        /{isAnnual ? 'year' : 'month'}
                      </span>
                    </div>
                    {isAnnual && Number(plan?.price || 0) > 0 && (
                      <div className="text-sm text-green-600 dark:text-green-400 mt-1">
                        Save 20% with annual billing
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-3">
                      {features.map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                          <span className="text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                  <CardFooter className="pt-4 pb-6">
                    <Button 
                      className="w-full" 
                      onClick={() => onSelectPlan(plan)}
                      variant={plan?.name?.toLowerCase() === 'professional' ? 'default' : 'outline'}
                    >
                      Choose {plan?.name || 'Plan'}
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-4xl mx-auto ${className}`}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Label htmlFor="billing-toggle">Monthly</Label>
            <Switch
              id="billing-toggle"
              checked={isAnnual}
              onCheckedChange={setIsAnnual}
            />
            <Label htmlFor="billing-toggle">Annual</Label>
            {isAnnual && (
              <Badge variant="secondary" className="ml-2">Save 20%</Badge>
            )}
          </div>
        </div>
        
        <Button 
          variant="outline" 
          onClick={() => setComparisonView(true)}
          className="flex items-center gap-2"
        >
          <BarChart3 className="h-4 w-4" />
          Compare All Plans
        </Button>
      </div>

      {/* Plan Slider */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigatePlan('prev')}
            disabled={currentIndex === 0}
            className="h-10 w-10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          
          <div className="flex-1 mx-4">
            <Slider
              value={[currentIndex]}
              onValueChange={handleSliderChange}
              max={sortedPlans.length - 1}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between mt-2 px-2">
              {sortedPlans.map((plan, index) => (
                <span 
                  key={plan.id} 
                  className={`text-xs ${index === currentIndex ? 'text-primary font-medium' : 'text-gray-500'}`}
                >
                  {plan?.name || 'Plan'}
                </span>
              ))}
            </div>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => navigatePlan('next')}
            disabled={currentIndex === sortedPlans.length - 1}
            className="h-10 w-10"
          >
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Animated Plan Card */}
      <div className="relative h-[450px] overflow-hidden px-2">
        <AnimatePresence mode="wait" custom={animationDirection}>
          <motion.div
            key={currentIndex}
            custom={animationDirection}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 },
              scale: { duration: 0.2 }
            }}
            className="absolute inset-0 px-2"
          >
            <Card className={`h-full flex flex-col ${getPlanColor(currentPlan?.name).border} hover:shadow-xl transition-shadow duration-300 relative`}>
              {currentPlan?.name?.toLowerCase() === 'professional' && (
                <Badge className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white z-10 px-3 py-1">
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className={`text-center pb-4 ${currentPlan?.name?.toLowerCase() === 'professional' ? 'pt-12' : 'pt-6'}`}>
                <div className={`flex justify-center mb-3 ${getPlanColor(currentPlan?.name).accent}`}>
                  {getPlanIcon(currentPlan?.name)}
                </div>
                <CardTitle className="text-2xl mb-2">{currentPlan?.name || 'Unknown Plan'}</CardTitle>
                <CardDescription className="text-base px-2">{currentPlan?.description || 'No description available'}</CardDescription>
                
                <div className="mt-4">
                  <div className="text-4xl font-bold text-gray-900 dark:text-white">
                    ${getPrice(currentPlan)}
                    <span className="text-lg font-normal text-gray-500 dark:text-gray-400">
                      /{isAnnual ? 'year' : 'month'}
                    </span>
                  </div>
                  {isAnnual && Number(currentPlan?.price || 0) > 0 && (
                    <div className="text-sm text-green-600 dark:text-green-400 mt-1">
                      Save ${(Number(currentPlan?.price || 0) * 2.4).toFixed(0)} per year
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex-1 px-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {getFeatures(currentPlan).map((feature, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center gap-2"
                    >
                      <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </motion.div>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="pt-4 pb-6 px-6">
                <Button 
                  className="w-full h-12 text-lg" 
                  onClick={() => onSelectPlan(currentPlan)}
                  variant={currentPlan?.name?.toLowerCase() === 'professional' ? 'default' : 'outline'}
                >
                  Choose {currentPlan?.name || 'Plan'}
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Plan Navigation Dots */}
      <div className="flex justify-center mt-6 space-x-2">
        {sortedPlans.map((_, index) => (
          <button
            key={index}
            onClick={() => {
              setAnimationDirection(index > currentIndex ? 'right' : 'left');
              setCurrentIndex(index);
            }}
            className={`w-3 h-3 rounded-full transition-all duration-200 ${
              index === currentIndex 
                ? 'bg-primary scale-125' 
                : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
            }`}
          />
        ))}
      </div>
    </div>
  );
}