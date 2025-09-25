import { useEffect, useState } from "react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Calendar, ShoppingCart, X } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { insertTeamSchema, type Team, type InsertTeam } from "@shared/schema";
import { useLocation } from "wouter";

// Extend shared schema for UI validation
const createTeamSchema = insertTeamSchema.pick({
  name: true,
  description: true,
  type: true,
}).extend({
  name: z.string().min(1, "Team name is required").max(50, "Team name must be under 50 characters"),
  description: z.string().max(200, "Description must be under 200 characters").optional(),
});

type CreateTeamForm = z.infer<typeof createTeamSchema>;

export default function TeamWorkspace() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showPlanOrderDialog, setShowPlanOrderDialog] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isPlanningActive, setIsPlanningActive] = useState(false);
  const [showTeamCoordination, setShowTeamCoordination] = useState(false);

  const { data: teams, isLoading: teamsLoading, error } = useQuery<Team[]>({
    queryKey: ["/api/teams"],
    enabled: isAuthenticated,
  });

  // Debugging for teams data
  console.log("=== TEAM WORKSPACE DEBUG ===");
  console.log("Teams loading:", teamsLoading);
  console.log("Teams data:", teams);
  console.log("Teams error:", error);
  console.log("User authenticated:", isAuthenticated);
  console.log("=== END TEAM WORKSPACE DEBUG ===");

  // Form setup
  const form = useForm<CreateTeamForm>({
    resolver: zodResolver(createTeamSchema),
    defaultValues: {
      name: "",
      description: "",
      type: undefined,
    },
  });

  // Create team mutation
  const createTeamMutation = useMutation({
    mutationFn: async (data: CreateTeamForm): Promise<Team> => {
      console.log("=== CREATING TEAM ===");
      console.log("Team data:", data);
      
      const response = await apiRequest("POST", "/api/teams", data);
      return await response.json();
    },
    onSuccess: (newTeam: Team) => {
      console.log("=== TEAM CREATED SUCCESSFULLY ===");
      console.log("New team:", newTeam);
      
      // Refresh teams list
      queryClient.invalidateQueries({ queryKey: ["/api/teams"] });
      
      // Close dialog and reset form
      setShowCreateDialog(false);
      form.reset();
      
      toast({
        title: "Team Created!",
        description: `Your team "${newTeam.name}" has been created successfully.`,
      });
    },
    onError: (error) => {
      console.error("=== TEAM CREATION ERROR ===");
      console.error("Error:", error);
      
      toast({
        title: "Failed to Create Team",
        description: "There was an error creating your team. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: CreateTeamForm) => {
    console.log("=== FORM SUBMITTED ===");
    console.log("Form data:", data);
    createTeamMutation.mutate(data);
  };

  // Handle create team button click
  const handleCreateTeam = () => {
    console.log("=== CREATE TEAM BUTTON CLICKED ===");
    console.log("User authenticated:", isAuthenticated);
    setShowCreateDialog(true);
  };

  // Handle plan order button click
  const handlePlanOrder = (team: Team) => {
    console.log("=== PLAN ORDER BUTTON CLICKED ===");
    console.log("Team:", team);
    setSelectedTeam(team);
    setIsPlanningActive(false); // Reset planning state
    setShowPlanOrderDialog(true);
  };

  // Handle start planning button click
  const handleStartPlanning = () => {
    console.log("=== START PLANNING BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    setIsPlanningActive(true);
    
    toast({
      title: "Planning Started!",
      description: `You're now planning an order for ${selectedTeam?.name}`,
    });
  };

  // Handle browse marketplace button click
  const handleBrowseMarketplace = () => {
    console.log("=== BROWSE MARKETPLACE BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
    toast({
      title: "Browse Marketplace",
      description: `Opening product catalog for ${selectedTeam?.name}`,
    });
    
    // Navigate to marketplace to browse products
    setLocation("/marketplace");
  };

  // Handle manage team order button click
  const handleManageTeamOrder = () => {
    console.log("=== MANAGE TEAM ORDER BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
    toast({
      title: "Team Coordination",
      description: `Opening team order management for ${selectedTeam?.name}`,
    });
    
    // Show team coordination interface
    setShowTeamCoordination(true);
  };

  // Handle finalize order button click
  const handleFinalizeOrder = () => {
    console.log("=== FINALIZE ORDER BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
    toast({
      title: "Order Finalized",
      description: `Completing order for ${selectedTeam?.name}`,
    });
    
    // Reset planning state and close dialog
    setIsPlanningActive(false);
    setShowPlanOrderDialog(false);
    
    // For now, just end the session
    // In the future, this would process the actual order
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

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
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
  }, [error, toast]);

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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-fresh-green to-deep-green py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Team Collaboration
          </h1>
          <p className="text-xl text-gray-700">
            Plan and coordinate fruit orders with your team, family, or community group
          </p>
        </div>
      </section>

      {/* Team Management */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-900">My Teams</h2>
            <Button 
              className="bg-fresh-green hover:bg-deep-green"
              onClick={handleCreateTeam}
              data-testid="button-create-team"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Team
            </Button>
          </div>

          {teamsLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">Loading your teams...</p>
            </div>
          ) : !teams || (Array.isArray(teams) && teams.length === 0) ? (
            <div className="text-center py-16">
              <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No teams yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Create your first team to start collaborating on fruit orders
              </p>
              <Button 
                className="bg-fresh-green hover:bg-deep-green"
                onClick={handleCreateTeam}
                data-testid="button-create-first-team"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Team
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.isArray(teams) && teams.map((team: any) => (
                <Card key={team.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{team.name}</CardTitle>
                        <p className="text-sm text-black font-medium mt-1">
                          {team.description}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-fresh-green/10 rounded-full flex items-center justify-center">
                        <Users className="h-6 w-6 text-fresh-green" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-black font-medium">Type</span>
                        <span className="capitalize text-black font-semibold">{team.type}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-black font-medium">Status</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          team.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {team.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="pt-3 flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1"
                          onClick={() => handlePlanOrder(team)}
                          data-testid={`button-plan-order-${team.id}`}
                        >
                          <Calendar className="h-3 w-3 mr-1" />
                          Plan Order
                        </Button>
                        <Button 
                          size="sm" 
                          className="flex-1 bg-fresh-green hover:bg-deep-green"
                          data-testid={`button-view-cart-${team.id}`}
                        >
                          <ShoppingCart className="h-3 w-3 mr-1" />
                          View Cart
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />

      {/* Create Team Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Team</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Team Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter team name..." 
                        {...field}
                        data-testid="input-team-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Team Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-team-type">
                          <SelectValue placeholder="Select team type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="family">Family</SelectItem>
                        <SelectItem value="office">Office</SelectItem>
                        <SelectItem value="community">Community</SelectItem>
                        <SelectItem value="friends">Friends</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe your team's purpose..."
                        className="resize-none"
                        {...field}
                        data-testid="textarea-team-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCreateDialog(false)}
                  data-testid="button-cancel-create-team"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-fresh-green hover:bg-deep-green"
                  disabled={createTeamMutation.isPending}
                  data-testid="button-submit-create-team"
                >
                  {createTeamMutation.isPending ? "Creating..." : "Create Team"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Plan Order Dialog */}
      <Dialog open={showPlanOrderDialog} onOpenChange={setShowPlanOrderDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Plan Order for {selectedTeam?.name}
            </DialogTitle>
            <p className="text-sm text-gray-600">
              Browse and add products to your team's order. Coordinate quantities and preferences with your team members.
            </p>
          </DialogHeader>
          
          <div className="space-y-6">
            {selectedTeam && (
              <>
                <div className="bg-fresh-green/10 p-4 rounded-lg">
                  <h3 className="font-semibold text-lg mb-2">Team: {selectedTeam.name}</h3>
                  <p className="text-sm text-gray-600">Type: {selectedTeam.type}</p>
                  <p className="text-sm text-gray-600">{selectedTeam.description}</p>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-semibold">Browse Products for Your Team</h4>
                  <p className="text-sm text-gray-600">
                    Add products to your team's shared cart. Coordinate quantities and preferences with team members.
                  </p>
                  
                  {!isPlanningActive ? (
                    /* Planning Start Interface */
                    <div className="border rounded-lg p-4 text-center">
                      <Calendar className="h-12 w-12 mx-auto text-fresh-green mb-2" />
                      <h5 className="font-medium">Team Order Planning</h5>
                      <p className="text-sm text-gray-600 mb-4">
                        Plan collaborative fruit orders with your team
                      </p>
                      <div className="space-x-2">
                        <Button 
                          variant="outline" 
                          onClick={() => setShowPlanOrderDialog(false)}
                          data-testid="button-close-plan-order"
                        >
                          Close
                        </Button>
                        <Button 
                          className="bg-fresh-green hover:bg-deep-green"
                          onClick={handleStartPlanning}
                          data-testid="button-start-planning"
                        >
                          Start Planning
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Active Planning Interface */
                    <div className="space-y-4">
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="font-medium text-green-800">Planning Session Active</span>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setIsPlanningActive(false)}
                            data-testid="button-stop-planning"
                          >
                            Stop Planning
                          </Button>
                        </div>
                        <p className="text-sm text-green-700 mt-2">
                          You're now planning an order for <strong>{selectedTeam?.name}</strong>
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card>
                          <CardContent className="p-4">
                            <h6 className="font-semibold mb-2">Browse Products</h6>
                            <p className="text-sm text-gray-600 mb-3">
                              Add fruits and vegetables to your team cart
                            </p>
                            <Button 
                              variant="outline" 
                              className="w-full"
                              onClick={handleBrowseMarketplace}
                              data-testid="button-browse-products"
                            >
                              <ShoppingCart className="h-4 w-4 mr-2" />
                              Browse Marketplace
                            </Button>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardContent className="p-4">
                            <h6 className="font-semibold mb-2">Team Coordination</h6>
                            <p className="text-sm text-gray-600 mb-3">
                              Coordinate with team members
                            </p>
                            <Button 
                              variant="outline" 
                              className="w-full"
                              onClick={handleManageTeamOrder}
                              data-testid="button-coordinate-team"
                            >
                              <Users className="h-4 w-4 mr-2" />
                              Manage Team Order
                            </Button>
                          </CardContent>
                        </Card>
                      </div>

                      <div className="flex justify-end space-x-2 pt-4">
                        <Button 
                          variant="outline"
                          onClick={() => setShowPlanOrderDialog(false)}
                          data-testid="button-close-planning"
                        >
                          Close
                        </Button>
                        <Button 
                          className="bg-fresh-green hover:bg-deep-green"
                          onClick={handleFinalizeOrder}
                          data-testid="button-finalize-order"
                        >
                          Finalize Order
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Team Coordination Dialog */}
      <Dialog open={showTeamCoordination} onOpenChange={setShowTeamCoordination}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-fresh-green" />
              <span>Team Order Coordination - {selectedTeam?.name}</span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Team Information */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-2">Team Details</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Team Name:</span> {selectedTeam?.name}
                </div>
                <div>
                  <span className="font-medium">Team Type:</span> {selectedTeam?.type}
                </div>
                <div className="col-span-2">
                  <span className="font-medium">Description:</span> {selectedTeam?.description || "No description provided"}
                </div>
              </div>
            </div>

            {/* Team Cart Section */}
            <div className="space-y-4">
              <h4 className="font-semibold">Team Cart & Order Management</h4>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h5 className="font-medium">Current Team Cart</h5>
                  <Button variant="outline" size="sm" data-testid="button-clear-team-cart">
                    Clear Cart
                  </Button>
                </div>
                
                <div className="text-center py-8 text-gray-500">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>No items in team cart yet</p>
                  <p className="text-sm">Use "Browse Marketplace" to add products</p>
                </div>
              </div>
            </div>

            {/* Team Member Coordination */}
            <div className="space-y-4">
              <h4 className="font-semibold">Member Coordination</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <h6 className="font-semibold mb-2">Team Members</h6>
                    <p className="text-sm text-gray-600 mb-3">
                      Manage who can participate in this order
                    </p>
                    <Button variant="outline" className="w-full" data-testid="button-manage-members">
                      <Users className="h-4 w-4 mr-2" />
                      Manage Members
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <h6 className="font-semibold mb-2">Order Schedule</h6>
                    <p className="text-sm text-gray-600 mb-3">
                      Set order deadlines and delivery timing
                    </p>
                    <Button variant="outline" className="w-full" data-testid="button-set-schedule">
                      <Calendar className="h-4 w-4 mr-2" />
                      Set Schedule
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button 
                variant="outline"
                onClick={() => setShowTeamCoordination(false)}
                data-testid="button-close-coordination"
              >
                Close
              </Button>
              <Button 
                onClick={() => {
                  setShowTeamCoordination(false);
                  setShowPlanOrderDialog(false);
                }}
                className="bg-fresh-green hover:bg-deep-green"
                data-testid="button-return-planning"
              >
                Return to Planning
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
