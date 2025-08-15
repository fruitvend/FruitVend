import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { DollarSign, Percent, Settings, Plus, Edit, Trash2, Calculator, ChevronDown, ChevronUp, Package, Store, User } from "lucide-react";
import type { FeeStructure } from "@shared/schema";

export default function FeeManagement() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<FeeStructure | null>(null);
  const [feeForm, setFeeForm] = useState({
    feeType: '',
    feeName: '',
    feeRate: '',
    fixedFee: '',
    minFee: '',
    maxFee: '',
    subscriptionTier: 'all',
    description: ''
  });
  const [calculatorForm, setCalculatorForm] = useState({
    orderAmount: '',
    vendorId: '',
    subscriptionTier: 'basic'
  });
  const [calculatedFees, setCalculatedFees] = useState(null);
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: fees = [], isLoading } = useQuery<FeeStructure[]>({
    queryKey: ['/api/fee-structure'],
  });

  // Get all products for admin inventory management
  const { data: allProducts = [], isLoading: productsLoading } = useQuery<any[]>({
    queryKey: ['/api/products'],
    enabled: isAdmin,
  });

  // Get all vendors for vendor information
  const { data: vendors = [], isLoading: vendorsLoading } = useQuery<any[]>({
    queryKey: ['/api/vendors'],
    enabled: isAdmin,
  });

  const createFeeMutation = useMutation({
    mutationFn: async (feeData: any) => {
      const response = await apiRequest("POST", "/api/fee-structure", feeData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/fee-structure'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Fee structure created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: async ({ id, feeData }: { id: string; feeData: any }) => {
      const response = await apiRequest("PUT", `/api/fee-structure/${id}`, feeData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/fee-structure'] });
      setEditingFee(null);
      resetForm();
      toast({
        title: "Success",
        description: "Fee structure updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteFeeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/fee-structure/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/fee-structure'] });
      toast({
        title: "Success",
        description: "Fee structure deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const calculateFeesMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/calculate-fees", data);
      return response.json();
    },
    onSuccess: (data) => {
      setCalculatedFees(data);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFeeForm({
      feeType: '',
      feeName: '',
      feeRate: '',
      fixedFee: '',
      minFee: '',
      maxFee: '',
      subscriptionTier: 'all',
      description: ''
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const feeData = {
      ...feeForm,
      feeRate: feeForm.feeRate ? parseFloat(feeForm.feeRate) / 100 : null, // Convert percentage to decimal
      fixedFee: feeForm.fixedFee ? parseFloat(feeForm.fixedFee) : null,
      minFee: feeForm.minFee ? parseFloat(feeForm.minFee) : null,
      maxFee: feeForm.maxFee ? parseFloat(feeForm.maxFee) : null,
      subscriptionTier: feeForm.subscriptionTier === 'all' ? null : feeForm.subscriptionTier || null
    };

    if (editingFee) {
      updateFeeMutation.mutate({ id: editingFee.id, feeData });
    } else {
      createFeeMutation.mutate(feeData);
    }
  };

  const handleEdit = (fee: FeeStructure) => {
    setEditingFee(fee);
    setFeeForm({
      feeType: fee.feeType,
      feeName: fee.feeName,
      feeRate: fee.feeRate ? (parseFloat(fee.feeRate) * 100).toString() : '', // Convert decimal to percentage
      fixedFee: fee.fixedFee || '',
      minFee: fee.minFee || '',
      maxFee: fee.maxFee || '',
      subscriptionTier: fee.subscriptionTier || 'all',
      description: fee.description || ''
    });
  };

  const handleCalculateFees = () => {
    calculateFeesMutation.mutate({
      orderAmount: parseFloat(calculatorForm.orderAmount),
      vendorId: calculatorForm.vendorId || 'sample-vendor',
      subscriptionTier: calculatorForm.subscriptionTier
    });
  };

  const getFeeTypeColor = (feeType: string) => {
    switch (feeType) {
      case 'transaction': return 'bg-blue-100 text-blue-800';
      case 'listing': return 'bg-green-100 text-green-800';
      case 'premium_feature': return 'bg-purple-100 text-purple-800';
      case 'payment_processing': return 'bg-orange-100 text-orange-800';
      case 'payout': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTierColor = (tier: string | null) => {
    if (!tier) return 'bg-gray-100 text-gray-800';
    switch (tier.toLowerCase()) {
      case 'basic': return 'bg-slate-100 text-slate-800';
      case 'professional': return 'bg-blue-100 text-blue-800';
      case 'premium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const toggleProductExpansion = (productId: string) => {
    const newExpanded = new Set(expandedProducts);
    if (newExpanded.has(productId)) {
      newExpanded.delete(productId);
    } else {
      newExpanded.add(productId);
    }
    setExpandedProducts(newExpanded);
  };

  const getVendorInfo = (vendorId: string) => {
    return vendors.find((vendor: any) => vendor.id === vendorId);
  };

  if (isLoading) {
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
            {isAdmin ? "Fee Structure Management" : "Platform Fee Structure"}
          </h1>
          <p className="text-xl text-gray-700">
            {isAdmin ? "Configure platform fees, transaction rates, and subscription pricing" : "View current platform fees and transaction rates"}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Tabs defaultValue="structure" className="space-y-6">
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-3' : 'grid-cols-1'}`}>
            <TabsTrigger value="structure">Fee Structure</TabsTrigger>
            {isAdmin && <TabsTrigger value="inventory">Inventory Management</TabsTrigger>}
            {isAdmin && <TabsTrigger value="calculator">Fee Calculator</TabsTrigger>}
          </TabsList>

          <TabsContent value="structure" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">FruitVend Fee Structure</h2>
              {isAdmin && (
                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-fresh-green hover:bg-deep-green">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Fee
                    </Button>
                  </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>{editingFee ? 'Edit Fee Structure' : 'Create Fee Structure'}</DialogTitle>
                    <DialogDescription>
                      Configure platform fees and transaction rates
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="feeType">Fee Type</Label>
                        <Select value={feeForm.feeType} onValueChange={(value) => setFeeForm({ ...feeForm, feeType: value })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select fee type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="transaction">Transaction</SelectItem>
                            <SelectItem value="listing">Listing</SelectItem>
                            <SelectItem value="premium_feature">Premium Feature</SelectItem>
                            <SelectItem value="payment_processing">Payment Processing</SelectItem>
                            <SelectItem value="payout">Payout</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="feeName">Fee Name</Label>
                        <Input
                          id="feeName"
                          value={feeForm.feeName}
                          onChange={(e) => setFeeForm({ ...feeForm, feeName: e.target.value })}
                          placeholder="e.g., Basic Transaction Fee"
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="feeRate">Fee Rate (%)</Label>
                        <Input
                          id="feeRate"
                          type="number"
                          step="0.01"
                          value={feeForm.feeRate}
                          onChange={(e) => setFeeForm({ ...feeForm, feeRate: e.target.value })}
                          placeholder="2.99"
                        />
                      </div>
                      <div>
                        <Label htmlFor="fixedFee">Fixed Fee ($)</Label>
                        <Input
                          id="fixedFee"
                          type="number"
                          step="0.01"
                          value={feeForm.fixedFee}
                          onChange={(e) => setFeeForm({ ...feeForm, fixedFee: e.target.value })}
                          placeholder="0.30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="minFee">Minimum Fee ($)</Label>
                        <Input
                          id="minFee"
                          type="number"
                          step="0.01"
                          value={feeForm.minFee}
                          onChange={(e) => setFeeForm({ ...feeForm, minFee: e.target.value })}
                          placeholder="0.30"
                        />
                      </div>
                      <div>
                        <Label htmlFor="maxFee">Maximum Fee ($)</Label>
                        <Input
                          id="maxFee"
                          type="number"
                          step="0.01"
                          value={feeForm.maxFee}
                          onChange={(e) => setFeeForm({ ...feeForm, maxFee: e.target.value })}
                          placeholder="25.00"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="subscriptionTier">Subscription Tier</Label>
                      <Select value={feeForm.subscriptionTier} onValueChange={(value) => setFeeForm({ ...feeForm, subscriptionTier: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="All tiers" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All tiers</SelectItem>
                          <SelectItem value="basic">Basic</SelectItem>
                          <SelectItem value="professional">Professional</SelectItem>
                          <SelectItem value="premium">Premium</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={feeForm.description}
                        onChange={(e) => setFeeForm({ ...feeForm, description: e.target.value })}
                        placeholder="Describe when this fee applies"
                      />
                    </div>

                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => {
                        setIsCreateDialogOpen(false);
                        setEditingFee(null);
                        resetForm();
                      }}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createFeeMutation.isPending || updateFeeMutation.isPending}>
                        {editingFee ? 'Update' : 'Create'} Fee
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
                </Dialog>
              )}
            </div>

            {/* Subscription Tiers Comparison */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Store className="h-6 w-6 text-green-600" />
                  Optimized Fee Structure - All fees per transaction
                </CardTitle>
                <CardDescription>
                  Clear, vendor-friendly pricing with competitive rates and flexible options
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  {/* Basic Tier */}
                  <Card className="border-2 border-gray-200 dark:border-gray-700">
                    <CardHeader className="text-center bg-gray-50 dark:bg-gray-800/50">
                      <CardTitle className="text-xl text-gray-900 dark:text-gray-100">Basic</CardTitle>
                      <div className="text-2xl font-bold text-green-600">FREE</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Perfect for getting started</div>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3 text-center">
                        <div className="text-lg font-semibold text-red-600">4.99% + $0.30</div>
                        <div className="border-t pt-3 space-y-2 text-sm">
                          <div>✓ 10 free listings/month</div>
                          <div>✓ $3 priority placement</div>
                          <div>✓ $1.50 standard payout (3-5 days)</div>
                          <div>✓ Basic analytics</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Professional Tier */}
                  <Card className="border-2 border-blue-500 relative">
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <Badge className="bg-blue-500 text-white">POPULAR</Badge>
                    </div>
                    <CardHeader className="text-center bg-blue-50 dark:bg-blue-900/20">
                      <CardTitle className="text-xl text-blue-900 dark:text-blue-100">Professional</CardTitle>
                      <div className="text-2xl font-bold text-blue-600">$15/month</div>
                      <div className="text-sm text-blue-600 dark:text-blue-400">Best value for growing businesses</div>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3 text-center">
                        <div className="text-lg font-semibold text-green-600">3.5% + $0.25</div>
                        <div className="border-t pt-3 space-y-2 text-sm">
                          <div>✓ 50 free listings/month</div>
                          <div>✓ 5 free priority/month, then $2</div>
                          <div>✓ FREE standard payout (1-2 days)</div>
                          <div>✓ Advanced analytics</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Premium Tier */}
                  <Card className="border-2 border-purple-500">
                    <CardHeader className="text-center bg-purple-50 dark:bg-purple-900/20">
                      <CardTitle className="text-xl text-purple-900 dark:text-purple-100">Premium</CardTitle>
                      <div className="text-2xl font-bold text-purple-600">$30/month</div>
                      <div className="text-sm text-purple-600 dark:text-purple-400">Maximum value & features</div>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3 text-center">
                        <div className="text-lg font-semibold text-green-600">1.99% + $0.20*</div>
                        <div className="text-xs text-green-600">*Waived for orders &gt;$50</div>
                        <div className="border-t pt-3 space-y-2 text-sm">
                          <div>✓ Unlimited free listings</div>
                          <div>✓ FREE priority + top placement</div>
                          <div>✓ FREE next-day payout</div>
                          <div>✓ Advanced analytics + API</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Payment Processing Fees */}
                <div className="mt-8 pt-8 border-t">
                  <h3 className="text-lg font-semibold mb-4">Payment Processing Fees</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="border border-gray-200">
                      <CardContent className="p-4 text-center">
                        <div className="font-medium">Credit/Debit Cards</div>
                        <div className="text-lg text-orange-600">2.99% + $0.30</div>
                        <div className="text-sm text-gray-600">Industry standard</div>
                      </CardContent>
                    </Card>
                    <Card className="border border-green-200">
                      <CardContent className="p-4 text-center">
                        <div className="font-medium">Digital Wallets</div>
                        <div className="text-lg text-green-600">1.5% + $0.05</div>
                        <div className="text-sm text-gray-600">Apple/Google Pay</div>
                      </CardContent>
                    </Card>
                    <Card className="border border-blue-200">
                      <CardContent className="p-4 text-center">
                        <div className="font-medium">Bank Transfers</div>
                        <div className="text-lg text-blue-600">0.5% (max $5)</div>
                        <div className="text-sm text-gray-600">ACH transfers</div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Payout Options */}
                <div className="mt-8 pt-8 border-t">
                  <h3 className="text-lg font-semibold mb-4">Payout Fees</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="text-center bg-gray-50">
                        <CardTitle className="text-lg">Basic</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2 text-sm">
                        <div>Standard (3-5 days): $1.50</div>
                        <div>Instant: 1.5% + $3 (max $20)</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="text-center bg-blue-50">
                        <CardTitle className="text-lg">Professional</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2 text-sm">
                        <div>Standard (1-2 days): FREE</div>
                        <div>Instant: 1% + $2 (max $15)</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="text-center bg-purple-50">
                        <CardTitle className="text-lg">Premium</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2 text-sm">
                        <div>Next-day: FREE</div>
                        <div>Instant: 0.5% + $1 (max $10)</div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Detailed Fee Breakdown</CardTitle>
                <CardDescription>Complete technical breakdown of all fees by category</CardDescription>
              </CardHeader>
              <CardContent>

            <div className="grid gap-4">
              {fees.map((fee: FeeStructure) => (
                <Card key={fee.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {fee.feeType === 'transaction' && <DollarSign className="h-5 w-5" />}
                          {fee.feeType === 'listing' && <Settings className="h-5 w-5" />}
                          {fee.feeType === 'premium_feature' && <Settings className="h-5 w-5" />}
                          {fee.feeType === 'payment_processing' && <Percent className="h-5 w-5" />}
                          {fee.feeType === 'payout' && <DollarSign className="h-5 w-5" />}
                          {fee.feeName}
                        </CardTitle>
                        <CardDescription>{fee.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getFeeTypeColor(fee.feeType)}>
                          {fee.feeType.replace('_', ' ')}
                        </Badge>
                        {fee.subscriptionTier && (
                          <Badge className={getTierColor(fee.subscriptionTier)}>
                            {fee.subscriptionTier}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        {fee.feeRate && (
                          <p className="text-sm text-gray-600">
                            Rate: {(parseFloat(fee.feeRate) * 100).toFixed(2)}%
                          </p>
                        )}
                        {fee.fixedFee && (
                          <p className="text-sm text-gray-600">
                            Fixed: ${fee.fixedFee}
                          </p>
                        )}
                        {fee.minFee && (
                          <p className="text-sm text-gray-600">
                            Min: ${fee.minFee}
                          </p>
                        )}
                        {fee.maxFee && (
                          <p className="text-sm text-gray-600">
                            Max: ${fee.maxFee}
                          </p>
                        )}
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              handleEdit(fee);
                              setIsCreateDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteFeeMutation.mutate(fee.id)}
                            disabled={deleteFeeMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            </CardContent>
            </Card>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="calculator" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Fee Calculator
                </CardTitle>
                <CardDescription>
                  Calculate fees for different order amounts and subscription tiers
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="orderAmount">Order Amount ($)</Label>
                    <Input
                      id="orderAmount"
                      type="number"
                      step="0.01"
                      value={calculatorForm.orderAmount}
                      onChange={(e) => setCalculatorForm({ ...calculatorForm, orderAmount: e.target.value })}
                      placeholder="100.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tier">Subscription Tier</Label>
                    <Select value={calculatorForm.subscriptionTier} onValueChange={(value) => setCalculatorForm({ ...calculatorForm, subscriptionTier: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basic">Basic</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="premium">Premium</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button onClick={handleCalculateFees} disabled={calculateFeesMutation.isPending}>
                      Calculate Fees
                    </Button>
                  </div>
                </div>

                {calculatedFees && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-lg mb-3">Fee Breakdown</h3>
                    <div className="space-y-2">
                      {(calculatedFees as any).feeBreakdown.map((fee: any, index: number) => (
                        <div key={index} className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">{fee.name}</span>
                          <span className="font-medium">${fee.amount.toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="border-t pt-2 mt-2 flex justify-between items-center font-semibold">
                        <span>Total Fees</span>
                        <span>${(calculatedFees as any).totalFees.toFixed(2)}</span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Subscription Tier: {(calculatedFees as any).subscriptionTier}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            </TabsContent>
          )}

          {/* Inventory Management Tab */}
          {isAdmin && (
            <TabsContent value="inventory" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Platform Inventory Overview</h2>
                <div className="flex items-center space-x-2">
                  <Package className="h-5 w-5 text-fresh-green" />
                  <span className="text-lg font-medium text-gray-600">
                    Total Products: {allProducts.length}
                  </span>
                </div>
              </div>

              {productsLoading || vendorsLoading ? (
                <div className="text-center py-8">
                  <p className="text-gray-600">Loading inventory...</p>
                </div>
              ) : allProducts.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-16">
                    <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No products in inventory
                    </h3>
                    <p className="text-gray-600">
                      Products added by vendors will appear here for monitoring
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {allProducts.map((product: any) => {
                    const vendor = getVendorInfo(product.vendorId);
                    const isExpanded = expandedProducts.has(product.id);
                    
                    return (
                      <Card key={product.id} className="overflow-hidden">
                        <CardContent className="p-0">
                          {/* Product Header - Always Visible */}
                          <div 
                            className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                            onClick={() => toggleProductExpansion(product.id)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                {product.imageUrl && (
                                  <img 
                                    src={product.imageUrl.startsWith('/objects/') 
                                      ? `/api${product.imageUrl}` 
                                      : product.imageUrl
                                    } 
                                    alt={product.name}
                                    className="w-16 h-16 object-cover rounded-lg"
                                  />
                                )}
                                <div className="flex-1">
                                  <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
                                  <p className="text-sm text-gray-600">
                                    ${product.price} per {product.unit}
                                  </p>
                                  <div className="flex items-center space-x-2 mt-1">
                                    <Badge variant={product.stockQuantity > 0 ? "default" : "secondary"}>
                                      {product.stockQuantity > 0 ? "In Stock" : "Out of Stock"}
                                    </Badge>
                                    {product.isOrganic && (
                                      <Badge variant="outline" className="text-xs">Organic</Badge>
                                    )}
                                    {product.isFeatured && (
                                      <Badge variant="outline" className="text-xs bg-yellow-50">Featured</Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleProductExpansion(product.id);
                                  }}
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>

                          {/* Expanded Product Details */}
                          {isExpanded && (
                            <div className="border-t bg-gray-50 p-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Vendor Information */}
                                <div className="space-y-3">
                                  <h4 className="font-medium text-gray-900 flex items-center">
                                    <Store className="h-4 w-4 mr-2" />
                                    Vendor Information
                                  </h4>
                                  {vendor ? (
                                    <div className="bg-white p-3 rounded-lg space-y-2">
                                      <div className="flex items-center space-x-2">
                                        <User className="h-4 w-4 text-gray-500" />
                                        <span className="font-medium">{vendor.businessName}</span>
                                      </div>
                                      <p className="text-sm text-gray-600">
                                        <strong>Contact:</strong> {vendor.contactEmail || 'N/A'}
                                      </p>
                                      <p className="text-sm text-gray-600">
                                        <strong>Phone:</strong> {vendor.contactPhone || 'N/A'}
                                      </p>
                                      <p className="text-sm text-gray-600">
                                        <strong>Address:</strong> {vendor.address || 'N/A'}
                                      </p>
                                      {vendor.description && (
                                        <p className="text-sm text-gray-600">
                                          <strong>Description:</strong> {vendor.description}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="bg-white p-3 rounded-lg">
                                      <p className="text-sm text-gray-500">Vendor information not available</p>
                                    </div>
                                  )}
                                </div>

                                {/* Product Details */}
                                <div className="space-y-3">
                                  <h4 className="font-medium text-gray-900 flex items-center">
                                    <Package className="h-4 w-4 mr-2" />
                                    Product Details
                                  </h4>
                                  <div className="bg-white p-3 rounded-lg space-y-2">
                                    <p className="text-sm">
                                      <strong>Stock Quantity:</strong> {product.stockQuantity} {product.unit}
                                    </p>
                                    <p className="text-sm">
                                      <strong>Category:</strong> {product.category?.name || 'N/A'}
                                    </p>
                                    {product.description && (
                                      <p className="text-sm">
                                        <strong>Description:</strong> {product.description}
                                      </p>
                                    )}
                                    <p className="text-sm">
                                      <strong>In Season:</strong> {product.isInSeason ? 'Yes' : 'No'}
                                    </p>
                                    {product.availableFrom && (
                                      <p className="text-sm">
                                        <strong>Available From:</strong> {new Date(product.availableFrom).toLocaleDateString()}
                                      </p>
                                    )}
                                    {product.availableUntil && (
                                      <p className="text-sm">
                                        <strong>Available Until:</strong> {new Date(product.availableUntil).toLocaleDateString()}
                                      </p>
                                    )}
                                    <p className="text-sm">
                                      <strong>Created:</strong> {new Date(product.createdAt).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>

      <Footer />
    </div>
  );
}