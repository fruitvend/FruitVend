import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    console.log(`=== QUERY FUNCTION: ${queryKey.join("/")} ===`);
    console.log('Environment:', import.meta.env.MODE);
    console.log('Base URL:', window.location.origin);
    
    const url = queryKey.join("/") as string;
    console.log('Full URL:', url);
    
    try {
      const res = await fetch(url, {
        credentials: "include",
      });

      console.log('Response status:', res.status);
      console.log('Response ok:', res.ok);
      
      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        console.log('Returning null for 401 unauthorized');
        return null;
      }

      await throwIfResNotOk(res);
      const data = await res.json();
      
      console.log('Response data type:', typeof data);
      console.log('Response is array:', Array.isArray(data));
      if (Array.isArray(data)) {
        console.log('Array length:', data.length);
        if (data.length > 0) {
          console.log('First item keys:', Object.keys(data[0] || {}));
        }
      }
      console.log('=== END QUERY FUNCTION ===');
      
      return data;
    } catch (error) {
      console.error(`=== QUERY ERROR: ${url} ===`);
      console.error('Error:', error);
      console.error('=== END QUERY ERROR ===');
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes cache for production stability
      retry: 3, // Enable retries for production resilience
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    },
    mutations: {
      retry: 2, // Enable retries for mutations too
    },
  },
});
