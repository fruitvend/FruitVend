import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Package, ArrowLeft, Upload, Calendar, DollarSign, Image, Info } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

// Product form schema
const productFormSchema = z.object({
  name: z.string().min(1, "Product name is required").max(100, "Name must be less than 100 characters"),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  price: z.string().min(1, "Price is required").refine((val) => !isNaN(Number(val)) && Number(val) > 0, "Price must be a positive number"),
  unit: z.string().min(1, "Unit is required"),
  stockQuantity: z.string().refine((val) => !isNaN(Number(val)) && Number(val) >= 0, "Stock quantity must be a non-negative number"),
  categoryId: z.string().min(1, "Category is required"),
  isOrganic: z.boolean().default(false),
  isInSeason: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  availableFrom: z.string().optional(),
  availableUntil: z.string().optional(),
});

type ProductFormData = z.infer<typeof productFormSchema>;

export default function AddProduct() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");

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

  // Get categories for the dropdown
  const { data: categories = [], isLoading: categoriesLoading, error: categoriesError } = useQuery({
    queryKey: ["/api/categories"],
    queryFn: async () => {
      console.log("ADD-PRODUCT Categories fetch starting:", {
        hostname: window.location.hostname,
        url: "/api/categories",
        isAuthenticated,
        timestamp: new Date().toISOString(),
      });
      
      const response = await fetch("/api/categories", {
        headers: {
          'Accept': 'application/json',
        },
        credentials: 'same-origin'
      });
      
      console.log("ADD-PRODUCT Categories response:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("ADD-PRODUCT Categories fetch failed:", errorText);
        throw new Error(`Failed to fetch categories: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log("ADD-PRODUCT Categories data received:", {
        isArray: Array.isArray(data),
        length: data?.length,
        firstItem: data?.[0],
      });
      
      return data;
    },
    enabled: isAuthenticated,
  });



  // Get user's vendor information
  const { data: vendors = [], isLoading: vendorsLoading } = useQuery({
    queryKey: ["/api/vendors"],
    enabled: isAuthenticated,
  });

  const userVendor = Array.isArray(vendors) ? vendors.find((vendor: any) => vendor.userId === user?.id) : null;

  // Handle image upload
  const handleGetUploadParameters = async () => {
    try {
      const response = await apiRequest("POST", "/api/objects/upload");
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error("Error getting upload parameters:", error);
      toast({
        title: "Upload Error",
        description: "Failed to get upload URL. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    try {
      if (result.successful && result.successful.length > 0) {
        const uploadedFile = result.successful[0];
        const imageURL = uploadedFile.uploadURL;
        
        // Process the uploaded image URL
        const response = await apiRequest("PUT", "/api/product-images", { imageURL });
        const data = await response.json();
        
        const normalizedPath = data.objectPath;
        setUploadedImageUrl(normalizedPath);
        form.setValue("imageUrl", normalizedPath);
        
        toast({
          title: "Image Uploaded",
          description: "Your product image has been uploaded successfully!",
        });
      }
    } catch (error) {
      console.error("Error processing upload:", error);
      toast({
        title: "Upload Error",
        description: "Failed to process uploaded image. Please try again.",
        variant: "destructive",
      });
    }
  };

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "",
      unit: "per lb",
      stockQuantity: "0",
      categoryId: "",
      isOrganic: false,
      isInSeason: true,
      isFeatured: false,
      imageUrl: "",
      availableFrom: "",
      availableUntil: "",
    },
  });

  // Debug logging for categories in deployed environment
  useEffect(() => {
    console.log("ADD-PRODUCT Categories debug:", {
      hostname: window.location.hostname,
      categories,
      categoriesLoading,
      categoriesError,
      isArray: Array.isArray(categories),
      length: categories?.length,
      isAuthenticated,
      formCategoryValue: form.getValues('categoryId'),
    });
    
    // Additional debugging for deployed environment
    if (window.location.hostname.includes('fruitvend.com') || window.location.hostname.includes('.replit.dev')) {
      console.log("DEPLOYED ENV - Category fetch details:", {
        url: "/api/categories",
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
      });
    }
  }, [categories, categoriesLoading, categoriesError, isAuthenticated, form]);

  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      if (!userVendor) {
        throw new Error("You must be registered as a vendor to add products");
      }

      const productData = {
        ...data,
        vendorId: userVendor.id,
        price: Number(data.price),
        stockQuantity: Number(data.stockQuantity),
        availableFrom: data.availableFrom ? new Date(data.availableFrom).toISOString() : null,
        availableUntil: data.availableUntil ? new Date(data.availableUntil).toISOString() : null,
        imageUrl: data.imageUrl || null,
      };

      return await apiRequest("POST", "/api/products", productData);
    },
    onSuccess: () => {
      toast({
        title: "Product Added Successfully",
        description: "Your product has been added to the marketplace",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setLocation("/vendor-dashboard");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      
      toast({
        title: "Error Adding Product",
        description: error.message || "Failed to add product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProductFormData) => {
    createProductMutation.mutate(data);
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

  if (!userVendor) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardContent className="p-8 text-center">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Vendor Registration Required</h2>
              <p className="text-gray-600 mb-6">
                You need to register as a vendor before you can add products to the marketplace.
              </p>
              <Button 
                onClick={() => setLocation("/vendor-registration")}
                className="bg-fresh-green hover:bg-deep-green"
              >
                Register as Vendor
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Header */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-4 mb-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/vendor-dashboard")}
              className="text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
          <div className="text-center">
            <h1 className="text-4xl font-bold text-white mb-4">Add New Product</h1>
            <p className="text-xl text-green-100">
              Add fresh products to your marketplace inventory
            </p>
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Package className="h-6 w-6 text-fresh-green" />
                <span>Product Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Basic Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Fresh Red Apples" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category *</FormLabel>
                          <Select 
                            onValueChange={(value) => {
                              console.log("ADD-PRODUCT Category selected:", {
                                selectedValue: value,
                                categoriesLength: categories?.length,
                                hostname: window.location.hostname,
                              });
                              field.onChange(value);
                            }} 
                            value={field.value}
                            onOpenChange={(open) => {
                              console.log("ADD-PRODUCT Select opened:", {
                                isOpen: open,
                                categoriesLoaded: !categoriesLoading,
                                categoriesCount: categories?.length,
                                currentValue: field.value,
                              });
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categoriesLoading ? (
                                <SelectItem value="loading" disabled>Loading categories...</SelectItem>
                              ) : Array.isArray(categories) && categories.length > 0 ? (
                                categories.map((category: any, index) => {
                                  console.log(`ADD-PRODUCT Rendering category ${index}:`, category.name);
                                  return (
                                    <SelectItem key={category.id} value={category.id}>
                                      {category.icon || '🍎'} {category.name}
                                    </SelectItem>
                                  );
                                })
                              ) : (
                                <SelectItem value="none" disabled>
                                  {categoriesError ? `Error: ${categoriesError.message}` : 'No categories available'}
                                </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe your product, its quality, origin, and any special features..."
                            className="min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Pricing and Stock */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-1">
                            <DollarSign className="h-4 w-4" />
                            <span>Price *</span>
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0"
                              placeholder="9.99" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="unit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="per lb">per lb</SelectItem>
                              <SelectItem value="per kg">per kg</SelectItem>
                              <SelectItem value="per basket">per basket</SelectItem>
                              <SelectItem value="per box">per box</SelectItem>
                              <SelectItem value="per bag">per bag</SelectItem>
                              <SelectItem value="per piece">per piece</SelectItem>
                              <SelectItem value="per dozen">per dozen</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="stockQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stock Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0"
                              placeholder="50" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Image Upload */}
                  <div className="space-y-4">
                    <Label className="flex items-center space-x-1">
                      <Image className="h-4 w-4" />
                      <span>Product Image</span>
                    </Label>
                    <div className="flex items-center space-x-4">
                      <ObjectUploader
                        maxNumberOfFiles={1}
                        maxFileSize={10485760} // 10MB
                        onGetUploadParameters={handleGetUploadParameters}
                        onComplete={handleUploadComplete}
                        buttonClassName="bg-fresh-green hover:bg-deep-green text-white"
                      >
                        <div className="flex items-center space-x-2">
                          <Upload className="h-4 w-4" />
                          <span>Upload Image</span>
                        </div>
                      </ObjectUploader>
                      {uploadedImageUrl && (
                        <div className="flex items-center space-x-2 text-sm text-green-600">
                          <span>✓ Image uploaded successfully</span>
                        </div>
                      )}
                    </div>
                    <FormField
                      control={form.control}
                      name="imageUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Or enter image URL manually</FormLabel>
                          <FormControl>
                            <Input 
                              type="url"
                              placeholder="https://example.com/product-image.jpg" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Product Properties */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="isOrganic"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Organic Product</FormLabel>
                            <div className="text-sm text-gray-600">
                              Is this product organically grown?
                            </div>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="isInSeason"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">In Season</FormLabel>
                            <div className="text-sm text-gray-600">
                              Is this product currently in season?
                            </div>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isFeatured"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5 flex-1">
                            <div className="flex items-center space-x-2">
                              <FormLabel className="text-base">Featured Product</FormLabel>
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
                                    <Info className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                  <DialogHeader>
                                    <DialogTitle>Featured Product Information</DialogTitle>
                                    <DialogDescription>
                                      Learn about featured product fees and benefits.
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                      <h4 className="font-semibold text-yellow-800 mb-2">Featured Product Fee</h4>
                                      <p className="text-sm text-yellow-700">
                                        Featured products in "Fresh picks this week" section incur an additional 
                                        <span className="font-semibold"> $2.99 per week</span> promotion fee.
                                      </p>
                                    </div>
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                      <h4 className="font-semibold text-green-800 mb-2">Benefits</h4>
                                      <ul className="text-sm text-green-700 space-y-1">
                                        <li>• Priority placement on homepage</li>
                                        <li>• Increased visibility to customers</li>
                                        <li>• Higher conversion rates</li>
                                        <li>• Featured badge on product</li>
                                      </ul>
                                    </div>
                                    <p className="text-xs text-gray-600">
                                      Fee is charged weekly while the product remains featured and active.
                                    </p>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <div className="text-sm text-gray-600">
                              Show in "Fresh picks this week"?
                            </div>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Availability Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="availableFrom"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>Available From</span>
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="date"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="availableUntil"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>Available Until</span>
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="date"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setLocation("/vendor-dashboard")}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createProductMutation.isPending}
                      className="bg-fresh-green hover:bg-deep-green"
                    >
                      {createProductMutation.isPending ? "Adding Product..." : "Add Product"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
}