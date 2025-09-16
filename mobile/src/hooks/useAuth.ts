import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "../services/queryClient";

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  location?: string;
  role?: string;
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    staleTime: 30 * 60 * 1000, // 30 minutes
    retry: 1, // Less aggressive retry for auth
  });

  if (__DEV__) {
    console.log("=== useAuth HOOK STATE ===");
    console.log("Loading:", isLoading);
    console.log("User:", user ? "authenticated" : "not authenticated");
    console.log("Error:", error);
    console.log("=== END useAuth HOOK STATE ===");
  }

  return {
    user: user as User | null,
    isLoading,
    error,
    isAuthenticated: !!user && !isLoading,
  };
}