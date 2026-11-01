import { useEffect, useState } from "react";
import { useLocation, useRoute, Link } from "wouter";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Save, Trash2, Calendar, Package, Info, Image, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

const editProductSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().min(1, "Description is required"),
  price: z.number().min(0.01, "Price must be greater than 0"),
  unit: z.string().min(1, "Unit is required"),
  categoryId: z.string().min(1, "Category is required"),
  stockQuantity: z.number().min(0, "Stock quantity cannot be negative"),
  isOrganic: z.boolean().default(false),
  isInSeason: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  availableFrom: z.string().optional(),
  availableUntil: z.string().optional(),
  imageUrl: z.string().optional(),
});

type EditProductForm = z.infer<typeof editProductSchema>;

export default function EditProduct() {
  const [, params] = useRoute("/edit-product/:id");
  const [location, navigate] = useLocation();
  const productId = params?.id;
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient();
  const [isImageUploading, setIsImageUploading] = useState(false);

  // Get categories for the select dropdown
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["/api/categories"],
    queryFn: () => fetch("/api/categories").then(res => res.json()),
    enabled: isAuthenticated,
  });

  // Get the product to edit
  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ["/api/products", productId],
    enabled: !!productId,
  }) as { data: any, isLoading: boolean };

  // Check if user is the owner of this product
  const { data: userVendor, isLoading: userVendorLoading } = useQuery({
    queryKey: ["/api/vendors/by-user", user?.id],
    enabled: !!user?.id,
  }) as { data: any; isLoading: boolean };

  const form = useForm<EditProductForm>({
    resolver: zodResolver(editProductSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      unit: "",
      categoryId: "",
      stockQuantity: 0,
      isOrganic: false,
      isInSeason: true,
      isFeatured: false,
      availableFrom: "",
      availableUntil: "",
      imageUrl: "",
    },
  });

  // Helper to format a date value to YYYY-MM-DD for date inputs
  const toDateInputValue = (val: string | null | undefined): string => {
    if (!val) return "";
    try {
      return new Date(val).toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  // Populate form when product data loads
  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name || "",
        description: product.description || "",
        price: parseFloat(product.price) || 0,
        unit: product.unit || "",
        categoryId: product.categoryId || "",
        stockQuantity: product.stockQuantity ?? 0,
        isOrganic: product.isOrganic ?? false,
        isInSeason: product.isInSeason ?? true,
        isFeatured: product.isFeatured ?? false,
        availableFrom: toDateInputValue(product.availableFrom),
        availableUntil: toDateInputValue(product.availableUntil),
        imageUrl: product.imageUrl || "",
      });
    }
  }, [product, form]);

  const handleGetUploadParameters = async () => {
    setIsImageUploading(true);
    try {
      const response = await apiRequest("POST", "/api/objects/upload");
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      setIsImageUploading(false);
      toast({
        title: "Upload Error",
        description: "Failed to get an upload URL. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUploadComplete = async (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>,
  ) => {
    try {
      if (!result.successful?.length) return;

      const response = await apiRequest("PUT", "/api/product-images", {
        imageURL: result.successful[0].uploadURL,
      });
      const data = await response.json();
      form.setValue("imageUrl", data.objectPath, { shouldDirty: true, shouldValidate: true });
      toast({
        title: "Image uploaded",
        description: "Save your product to apply the new image.",
      });
    } catch (error) {
      toast({
        title: "Upload Error",
        description: "The image uploaded, but could not be attached to the product.",
        variant: "destructive",
      });
    } finally {
      setIsImageUploading(false);
    }
  };

  const updateProductMutation = useMutation({
    mutationFn: async (data: EditProductForm) => {
      return apiRequest("PATCH", `/api/products/${productId}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Product updated successfully",
        description: "Your product has been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products", productId] });
      queryClient.invalidateQueries({ queryKey: ["/api/products", "featured"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      navigate("/vendor-dashboard");
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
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
        title: "Error updating product",
        description: "There was an error updating your product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/products/${productId}`);
    },
    onSuccess: () => {
      toast({
        title: "Product deleted successfully",
        description: "Your product has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      navigate("/vendor-dashboard");
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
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
        title: "Error deleting product",
        description: "There was an error deleting your product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      deleteProductMutation.mutate();
    }
  };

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

  if (isLoading || !isAuthenticated || productLoading || userVendorLoading) {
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

  // Check if user owns this product
  if (!product || product.vendorId !== userVendor?.id) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Product Not Found</h1>
            <p className="text-gray-600 mb-8">This product doesn't exist or you don't have permission to edit it.</p>
            <Link href="/vendor-dashboard">
              <Button>Back to Dashboard</Button>
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/vendor-dashboard">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
                <p className="text-sm text-gray-600">Update your product details</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Badge variant={product.stockQuantity > 0 ? "default" : "secondary"}>
                {product.stockQuantity > 0 ? "In Stock" : "Out of Stock"}
              </Badge>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleteProductMutation.isPending}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => updateProductMutation.mutate(data))} className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Package className="h-5 w-5" />
                  <span>Product Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Organic Red Apples" {...field} />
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
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categoriesLoading ? (
                              <SelectItem value="loading" disabled>Loading categories...</SelectItem>
                            ) : Array.isArray(categories) && categories.length > 0 ? (
                              categories.map((category: any) => (
                                <SelectItem key={category.id} value={category.id}>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-lg">{category.icon || '🍎'}</span>
                                    <span>{category.name}</span>
                                  </div>
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="none" disabled>No categories available</SelectItem>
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
                          placeholder="Describe your product, growing methods, taste, and quality..."
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => {
                    const imageSrc = field.value?.startsWith("/objects/")
                      ? `/api${field.value}`
                      : field.value;

                    return (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Image className="h-4 w-4" />
                          Product Image
                        </FormLabel>
                        <div className="space-y-4">
                          {imageSrc ? (
                            <div className="flex flex-wrap items-center gap-4">
                              <img
                                src={imageSrc}
                                alt={`${product.name} product`}
                                className="h-28 w-28 rounded-lg border object-cover"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.onChange("")}
                              >
                                <X className="mr-2 h-4 w-4" />
                                Remove image
                              </Button>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-600">No product image added.</p>
                          )}

                          <div className="flex flex-wrap items-center gap-3">
                            <ObjectUploader
                              maxNumberOfFiles={1}
                              maxFileSize={10485760}
                              onGetUploadParameters={handleGetUploadParameters}
                              onComplete={handleUploadComplete}
                              buttonClassName="bg-fresh-green text-white hover:bg-deep-green"
                            >
                              <span className="flex items-center gap-2">
                                <Upload className="h-4 w-4" />
                                Upload replacement image
                              </span>
                            </ObjectUploader>
                            <span className="text-xs text-gray-500">One image, up to 10 MB.</span>
                          </div>

                          <FormControl>
                            <Input
                              type="url"
                              placeholder="Or enter an image URL"
                              {...field}
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price ($)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01"
                            placeholder="0.00"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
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
                        <FormLabel>Unit</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., lb, kg, each" {...field} />
                        </FormControl>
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
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="isOrganic"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Organic Product</FormLabel>
                          <div className="text-sm text-gray-600">
                            Is this product certified organic?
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
              </CardContent>
            </Card>

            <div className="flex justify-end space-x-4">
              <Link href="/vendor-dashboard">
                <Button variant="outline" type="button">
                  Cancel
                </Button>
              </Link>
              <Button 
                type="submit" 
                className="bg-fresh-green hover:bg-deep-green"
                disabled={updateProductMutation.isPending || isImageUploading}
              >
                <Save className="h-4 w-4 mr-2" />
                {isImageUploading
                  ? "Uploading image..."
                  : updateProductMutation.isPending
                    ? "Saving..."
                    : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      <Footer />
    </div>
  );
}