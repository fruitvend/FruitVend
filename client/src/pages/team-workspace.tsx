import { useEffect } from "react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Plus, Calendar, ShoppingCart, Video, Phone, PhoneCall } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function TeamWorkspace() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  const { data: teams, isLoading: teamsLoading, error } = useQuery({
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

  // Handle call button functionality
  const handleVideoCall = (teamId: string, teamName: string) => {
    console.log("=== VIDEO CALL BUTTON CLICKED ===");
    console.log("Team ID:", teamId);
    console.log("Team Name:", teamName);
    console.log("User ID:", isAuthenticated ? "45750584" : "not authenticated");
    
    // Check if video call is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast({
        title: "Video Call Not Supported",
        description: "Your browser doesn't support video calls",
        variant: "destructive",
      });
      return;
    }

    // Test media permissions
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        console.log("Media permissions granted:", stream);
        toast({
          title: "Starting Video Call",
          description: `Connecting to ${teamName}...`,
        });
        // Here would be WebRTC signaling logic
        stream.getTracks().forEach(track => track.stop()); // Clean up test stream
      })
      .catch(error => {
        console.error("Media permission error:", error);
        toast({
          title: "Permission Denied",
          description: "Please allow camera and microphone access",
          variant: "destructive",
        });
      });
  };

  const handleAudioCall = (teamId: string, teamName: string) => {
    console.log("=== AUDIO CALL BUTTON CLICKED ===");
    console.log("Team ID:", teamId);
    console.log("Team Name:", teamName);
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast({
        title: "Audio Call Not Supported",
        description: "Your browser doesn't support audio calls",
        variant: "destructive",
      });
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        console.log("Audio permissions granted:", stream);
        toast({
          title: "Starting Audio Call",
          description: `Connecting to ${teamName}...`,
        });
        stream.getTracks().forEach(track => track.stop()); // Clean up test stream
      })
      .catch(error => {
        console.error("Audio permission error:", error);
        toast({
          title: "Permission Denied",
          description: "Please allow microphone access",
          variant: "destructive",
        });
      });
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
            <Button className="bg-fresh-green hover:bg-deep-green">
              <Plus className="h-4 w-4 mr-2" />
              Create Team
            </Button>
          </div>

          {teamsLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">Loading your teams...</p>
            </div>
          ) : !teams || teams.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No teams yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Create your first team to start collaborating on fruit orders
              </p>
              <Button className="bg-fresh-green hover:bg-deep-green">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Team
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teams.map((team: any) => (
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
                      <div className="pt-3 space-y-2">
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="flex-1"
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
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="flex-1 border-blue-300 text-blue-600 hover:bg-blue-50"
                            onClick={() => handleVideoCall(team.id, team.name)}
                            data-testid={`button-video-call-${team.id}`}
                          >
                            <Video className="h-3 w-3 mr-1" />
                            Video Call
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="flex-1 border-green-300 text-green-600 hover:bg-green-50"
                            onClick={() => handleAudioCall(team.id, team.name)}
                            data-testid={`button-audio-call-${team.id}`}
                          >
                            <Phone className="h-3 w-3 mr-1" />
                            Audio Call
                          </Button>
                        </div>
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
    </div>
  );
}
