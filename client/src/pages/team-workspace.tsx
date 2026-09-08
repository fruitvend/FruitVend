import { useEffect, useState } from "react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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

const getTodayInputValue = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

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
  const [showTeamMarketplace, setShowTeamMarketplace] = useState(false);
  const [teamCartData, setTeamCartData] = useState<any[]>([]);
  const [showViewCart, setShowViewCart] = useState(false);
  const [selectedTeamForCart, setSelectedTeamForCart] = useState<Team | null>(null);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [newMemberId, setNewMemberId] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");

  const { data: teams, isLoading: teamsLoading, error } = useQuery<Team[]>({
    queryKey: ["/api/teams"],
    enabled: isAuthenticated,
  });

  const { data: teamMembers = [], isLoading: teamMembersLoading } = useQuery<any[]>({
    queryKey: ["/api/teams", selectedTeam?.id, "members"],
    queryFn: async () => {
      const response = await fetch(`/api/teams/${selectedTeam?.id}/members`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to load team members");
      }
      return response.json();
    },
    enabled: showMembersDialog && Boolean(selectedTeam?.id),
  });

  const addMemberMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTeam?.id || !newMemberId.trim()) {
        throw new Error("Enter a user ID to add.");
      }
      const response = await apiRequest(
        "POST",
        `/api/teams/${selectedTeam.id}/members`,
        { userId: newMemberId.trim(), role: "member" },
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/teams", selectedTeam?.id, "members"],
      });
      setNewMemberId("");
      toast({
        title: "Member added",
        description: "The user can now participate in this team order.",
      });
    },
    onError: (memberError: any) => {
      toast({
        title: "Unable to add member",
        description: memberError?.message || "Check the user ID and try again.",
        variant: "destructive",
      });
    },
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

  // Handle view cart button click
  const handleViewCart = (team: Team) => {
    setSelectedTeamForCart(team);
    setShowViewCart(true);
  };

  // Handle start planning button click
  const handleStartPlanning = () => {
    console.log("=== START PLANNING BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    setIsPlanningActive(true);
  };

  // Handle browse marketplace button click
  const handleBrowseMarketplace = () => {
    console.log("=== BROWSE MARKETPLACE BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
    // Show team marketplace instead of navigating away
    setShowTeamMarketplace(true);
  };

  // Handle manage team order button click
  const handleManageTeamOrder = () => {
    console.log("=== MANAGE TEAM ORDER BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
    // Show team coordination interface
    setShowTeamCoordination(true);
  };

  const handleManageMembers = () => {
    if (!selectedTeam) return;
    setShowMembersDialog(true);
  };

  const handleSetSchedule = () => {
    if (!selectedTeam) return;
    const savedSchedule = localStorage.getItem(`fruitvend_team_schedule_${selectedTeam.id}`);
    if (savedSchedule) {
      try {
        const parsedSchedule = JSON.parse(savedSchedule);
        const savedDateTime = parsedSchedule.date && parsedSchedule.time
          ? new Date(`${parsedSchedule.date}T${parsedSchedule.time}`)
          : null;
        if (savedDateTime && !Number.isNaN(savedDateTime.getTime()) && savedDateTime > new Date()) {
          setScheduleDate(parsedSchedule.date);
          setScheduleTime(parsedSchedule.time);
        } else {
          setScheduleDate("");
          setScheduleTime("");
        }
      } catch {
        setScheduleDate("");
        setScheduleTime("");
      }
    }
    setShowScheduleDialog(true);
  };

  const handleSaveSchedule = () => {
    if (!selectedTeam) return;
    if (!scheduleDate || !scheduleTime) {
      toast({
        title: "Schedule is incomplete",
        description: "Choose both a date and a time.",
        variant: "destructive",
      });
      return;
    }

    const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      toast({
        title: "Schedule must be in the future",
        description: "Choose a date and time that has not passed yet.",
        variant: "destructive",
      });
      return;
    }

    localStorage.setItem(
      `fruitvend_team_schedule_${selectedTeam.id}`,
      JSON.stringify({ date: scheduleDate, time: scheduleTime }),
    );
    setShowScheduleDialog(false);
    toast({
      title: "Schedule saved",
      description: `The team order is planned for ${scheduleDate} at ${scheduleTime}.`,
    });
  };

  // Handle finalize order button click
  const handleFinalizeOrder = () => {
    console.log("=== FINALIZE ORDER BUTTON CLICKED ===");
    console.log("Selected Team:", selectedTeam);
    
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
                          onClick={() => handleViewCart(team)}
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
            <DialogDescription>
              Create a shared team space for coordinating produce orders.
            </DialogDescription>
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
            <DialogDescription>
              Browse and add products to your team's order. Coordinate quantities and preferences with your team members.
            </DialogDescription>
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
            <DialogDescription>
              Coordinate members, products, and timing for this team order.
            </DialogDescription>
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
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setTeamCartData([])}
                    disabled={teamCartData.length === 0}
                    data-testid="button-clear-team-cart"
                  >
                    Clear Cart
                  </Button>
                </div>
                
                {teamCartData.length > 0 ? (
                  <div className="space-y-3">
                    {teamCartData.map((item, index) => (
                      <div key={index} className="flex items-center justify-between bg-white border rounded-lg p-3">
                        <div className="flex-1">
                          <h6 className="font-medium">{item.product?.name}</h6>
                          <p className="text-sm text-gray-600">
                            Quantity: {item.quantity} • ${(parseFloat(item.product?.price || "0") * item.quantity).toFixed(2)}
                          </p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setTeamCartData(prev => prev.filter((_, i) => i !== index));
                          }}
                          data-testid={`button-remove-team-item-${index}`}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                    <div className="pt-3 border-t">
                      <p className="font-semibold text-right">
                        Total: ${teamCartData.reduce((sum, item) => sum + (parseFloat(item.product?.price || "0") * item.quantity), 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>No items in team cart yet</p>
                    <p className="text-sm">Use "Browse Marketplace" to add products</p>
                  </div>
                )}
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
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleManageMembers}
                      data-testid="button-manage-members"
                    >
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
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleSetSchedule}
                      data-testid="button-set-schedule"
                    >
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

      {/* Manage Members Dialog */}
      <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Members</DialogTitle>
            <DialogDescription>
              Add users who should be able to participate in the {selectedTeam?.name} team order.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="new-member-id" className="text-sm font-medium">
                User ID
              </label>
              <div className="flex gap-2">
                <Input
                  id="new-member-id"
                  value={newMemberId}
                  onChange={(event) => setNewMemberId(event.target.value)}
                  placeholder="Enter a user's ID"
                />
                <Button
                  onClick={() => addMemberMutation.mutate()}
                  disabled={addMemberMutation.isPending || !newMemberId.trim()}
                >
                  {addMemberMutation.isPending ? "Adding..." : "Add"}
                </Button>
              </div>
            </div>

            <div className="rounded-lg border p-3">
              <h4 className="mb-2 font-medium">Current members</h4>
              {teamMembersLoading ? (
                <p className="text-sm text-gray-500">Loading members...</p>
              ) : teamMembers.length === 0 ? (
                <p className="text-sm text-gray-500">No members found.</p>
              ) : (
                <div className="space-y-2">
                  {teamMembers.map((member: any) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm"
                    >
                      <span>{member.userId}</span>
                      <span className="text-gray-500">{member.role || "member"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMembersDialog(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Set Schedule Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Set Order Schedule</DialogTitle>
            <DialogDescription>
              Choose when the team plans to place this order. The schedule is saved for this team on this device.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="team-schedule-date" className="text-sm font-medium">
                Order date
              </label>
              <Input
                id="team-schedule-date"
                type="date"
                min={getTodayInputValue()}
                value={scheduleDate}
                onChange={(event) => setScheduleDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="team-schedule-time" className="text-sm font-medium">
                Order time
              </label>
              <Input
                id="team-schedule-time"
                type="time"
                value={scheduleTime}
                onChange={(event) => setScheduleTime(event.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScheduleDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveSchedule}
              className="bg-fresh-green hover:bg-deep-green"
            >
              Save Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Team Marketplace Dialog */}
      <Dialog open={showTeamMarketplace} onOpenChange={setShowTeamMarketplace}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingCart className="h-5 w-5 text-fresh-green" />
              <span>Browse Products for {selectedTeam?.name}</span>
            </DialogTitle>
            <DialogDescription>
              Add products to the shared cart for this team order.
            </DialogDescription>
          </DialogHeader>
          
          <TeamMarketplace 
            selectedTeam={selectedTeam}
            onClose={() => setShowTeamMarketplace(false)}
            onReturnToPlanning={() => {
              setShowTeamMarketplace(false);
              // Keep the planning dialog open when returning
            }}
            onContinueWithCart={(teamCart) => {
              setShowTeamMarketplace(false);
              // Pass team cart to coordination dialog
              setShowTeamCoordination(true);
              // Store team cart in parent state for coordination
              setTeamCartData(teamCart);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* View Team Cart Dialog */}
      <ViewTeamCartDialog 
        open={showViewCart}
        onOpenChange={setShowViewCart}
        team={selectedTeamForCart}
      />
    </div>
  );
}

// View Team Cart Dialog Component
function ViewTeamCartDialog({ open, onOpenChange, team }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: Team | null;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch team cart items
  const { data: teamCartItems = [], isLoading, error } = useQuery({
    queryKey: ["/api/cart", { teamId: team?.id }],
    queryFn: async () => {
      if (!team?.id) return [];
      const response = await fetch(`/api/cart?teamId=${team.id}`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error('Failed to fetch team cart');
      }
      return response.json();
    },
    enabled: !!team?.id && open,
  });

  // Update cart item quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ cartItemId, quantity }: { cartItemId: string; quantity: number }) => {
      if (quantity === 0) {
        return fetch(`/api/cart/${cartItemId}`, { method: 'DELETE' });
      }
      return fetch(`/api/cart/${cartItemId}`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", { teamId: team?.id }] });
      toast({
        title: "Cart Updated",
        description: "Item quantity has been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to update cart item",
        variant: "destructive",
      });
    },
  });

  // Clear team cart mutation
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      return fetch(`/api/cart?teamId=${team?.id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", { teamId: team?.id }] });
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from the team cart",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: "Failed to clear cart",
        variant: "destructive",
      });
    },
  });

  const handleQuantityChange = (cartItemId: string, newQuantity: number) => {
    updateQuantityMutation.mutate({ cartItemId, quantity: newQuantity });
  };

  const handleClearCart = () => {
    clearCartMutation.mutate();
  };

  const totalAmount = Array.isArray(teamCartItems) ? teamCartItems.reduce((total: number, item: any) => {
    const price = parseFloat(item.product?.price || '0');
    return total + (price * item.quantity);
  }, 0) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <ShoppingCart className="h-5 w-5" />
            <span>{team?.name} Team Cart</span>
          </DialogTitle>
          <DialogDescription>
            Review and update the products in this team&apos;s shared cart.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-fresh-green"></div>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">
              <p>Error loading team cart</p>
            </div>
          ) : !Array.isArray(teamCartItems) || teamCartItems.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Cart is Empty</h3>
              <p className="text-gray-600">This team hasn't added any products yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Array.isArray(teamCartItems) && teamCartItems.map((item: any) => (
                <div 
                  key={item.id} 
                  className="flex items-center justify-between bg-white border rounded-lg p-4"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{item.product?.name}</h4>
                    <p className="text-sm text-gray-600">
                      ${item.product?.price} per {item.product?.unit}
                    </p>
                    <p className="text-sm text-gray-500">
                      by {item.product?.vendor?.businessName}
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleQuantityChange(item.id, Math.max(0, item.quantity - 1))}
                        disabled={updateQuantityMutation.isPending}
                        data-testid={`button-decrease-quantity-${item.id}`}
                      >
                        -
                      </Button>
                      <span className="text-sm font-medium w-8 text-center">
                        {item.quantity}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                        disabled={updateQuantityMutation.isPending}
                        data-testid={`button-increase-quantity-${item.id}`}
                      >
                        +
                      </Button>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-medium">
                        ${(parseFloat(item.product?.price || '0') * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              
              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Total: ${totalAmount.toFixed(2)}</span>
                  <Button 
                    variant="outline" 
                    onClick={handleClearCart}
                    disabled={clearCartMutation.isPending}
                    data-testid="button-clear-team-cart-dialog"
                  >
                    Clear Cart
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t pt-4">
          <div className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              data-testid="button-close-view-cart"
            >
              Close
            </Button>
            {Array.isArray(teamCartItems) && teamCartItems.length > 0 && (
              <Button 
                className="bg-fresh-green hover:bg-deep-green"
                onClick={() => {
                  // Store minimal team checkout data in localStorage and navigate to checkout
                  localStorage.setItem('team_checkout_data', JSON.stringify({
                    teamId: team?.id,
                    teamName: team?.name,
                  }));
                  onOpenChange(false); // Close the dialog first
                  window.location.href = '/checkout?team=true';
                }}
                data-testid="button-checkout-team-cart"
              >
                Proceed to Checkout
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Team Marketplace Component
function TeamMarketplace({ selectedTeam, onClose, onReturnToPlanning, onContinueWithCart }: {
  selectedTeam: Team | null;
  onClose: () => void;
  onReturnToPlanning: () => void;
  onContinueWithCart: (teamCart: any[]) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all products
  const { data: products, isLoading } = useQuery({
    queryKey: ["/api/products"],
  });

  // Team cart state (in the future this would be persisted)
  const [teamCart, setTeamCart] = useState<any[]>([]);

  // Add to team cart mutation
  const addToTeamCartMutation = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      console.log("=== MUTATION FUNCTION CALLED ===");
      console.log("ProductId:", productId, "Quantity:", quantity, "TeamId:", selectedTeam?.id);
      
      // Call the server API to add item to team cart
      const requestBody = {
        productId,
        quantity,
        teamId: selectedTeam?.id,
      };
      
      console.log("Request body:", requestBody);
      
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server error:", errorText);
        throw new Error(`Failed to add to team cart: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log("Server response:", result);
      return result;
    },
    onSuccess: (data, variables) => {
      const product = Array.isArray(products) ? products.find((p: any) => p.id === variables.productId) : null;
      if (product) {
        // Update local state for immediate UI feedback
        setTeamCart(prev => {
          const existing = prev.find(item => item.productId === variables.productId);
          if (existing) {
            return prev.map(item => 
              item.productId === variables.productId 
                ? { ...item, quantity: item.quantity + variables.quantity }
                : item
            );
          } else {
            return [...prev, {
              productId: variables.productId,
              quantity: variables.quantity,
              product: product,
              teamId: selectedTeam?.id
            }];
          }
        });

        // Invalidate team cart queries to refresh server data
        queryClient.invalidateQueries({ queryKey: ["/api/cart", { teamId: selectedTeam?.id }] });

        toast({
          title: "Added to Team Cart",
          description: `${product.name} added to ${selectedTeam?.name}'s cart`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to add product to team cart",
        variant: "destructive",
      });
    },
  });

  const handleAddToTeamCart = (productId: string) => {
    console.log("=== ADD TO TEAM CART BUTTON CLICKED ===");
    console.log("Product ID:", productId);
    console.log("Selected Team:", selectedTeam);
    console.log("Team ID:", selectedTeam?.id);
    addToTeamCartMutation.mutate({ productId, quantity: 1 });
  };

  // Handle continue with cart
  const handleContinueWithCart = () => {
    console.log("=== CONTINUE WITH CART BUTTON CLICKED ===");
    console.log("Team Cart:", teamCart);
    console.log("Selected Team:", selectedTeam);
    
    onContinueWithCart(teamCart);
    
    toast({
      title: "Cart Ready",
      description: `${teamCart.length} items ready for team coordination`,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fresh-green mx-auto mb-4"></div>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Cart Summary */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShoppingCart className="h-5 w-5 text-green-600" />
            <span className="font-medium text-green-800">
              {selectedTeam?.name} Cart ({teamCart.length} items)
            </span>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setTeamCart([])}
            disabled={teamCart.length === 0}
            data-testid="button-clear-team-cart"
          >
            Clear
          </Button>
        </div>
        {teamCart.length > 0 && (
          <div className="mt-3 space-y-2">
            {teamCart.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm bg-white rounded p-2">
                <span>{item.product?.name} x{item.quantity}</span>
                <span className="font-medium">${(parseFloat(item.product?.price || "0") * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Products Grid */}
      <div className="space-y-4">
        <h4 className="font-semibold">Available Products</h4>
        
        {products && Array.isArray(products) && products.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product: any) => (
              <Card key={product.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-medium">{product.name}</h5>
                      <p className="text-sm text-gray-600">{product.description}</p>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-lg font-bold text-fresh-green">
                          ${product.price}
                        </span>
                        <span className="text-sm text-gray-500 ml-1">
                          {product.unit}
                        </span>
                      </div>
                      
                      <Button
                        size="sm"
                        onClick={() => handleAddToTeamCart(product.id)}
                        disabled={addToTeamCartMutation.isPending}
                        className="bg-fresh-green hover:bg-deep-green"
                        data-testid={`button-add-team-cart-${product.id}`}
                      >
                        {addToTeamCartMutation.isPending ? "Adding..." : "Add to Team Cart"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No products available</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between pt-4 border-t">
        <Button 
          variant="outline"
          onClick={onClose}
          data-testid="button-close-team-marketplace"
        >
          Close
        </Button>
        <div className="space-x-2">
          <Button 
            variant="outline"
            onClick={onReturnToPlanning}
            data-testid="button-return-to-planning"
          >
            Back to Planning
          </Button>
          <Button 
            className="bg-fresh-green hover:bg-deep-green"
            disabled={teamCart.length === 0}
            onClick={handleContinueWithCart}
            data-testid="button-continue-with-team-cart"
          >
            Continue with Cart ({teamCart.length})
          </Button>
        </div>
      </div>

    </div>
  );
}
