import { useQuery } from "@tanstack/react-query";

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
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isVendor: user?.role === "vendor" || user?.role === "admin",
    isCustomer: user?.role === "customer" || user?.role === "vendor" || user?.role === "admin",
  };
}
