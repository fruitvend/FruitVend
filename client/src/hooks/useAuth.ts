import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";

interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  location?: string;
  role?: "admin" | "vendor" | "customer";
  createdAt?: string;
  updatedAt?: string;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  // Debug logging for auth state changes
  console.log("=== useAuth HOOK STATE ===");
  console.log("Loading:", isLoading);
  console.log("User:", user);
  console.log("Error:", error);
  console.log("Authenticated:", !!user);
  console.log("=== END useAuth HOOK STATE ===");

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isVendor: user?.role === "vendor" || user?.role === "admin",
    isCustomer: user?.role === "customer" || user?.role === "vendor" || user?.role === "admin",
  };
}
