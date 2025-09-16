import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Mobile app configuration
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:5000' // Development
  : 'https://your-production-domain.com'; // Production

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
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  
  const res = await fetch(fullUrl, {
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
    const url = queryKey.join("/") as string;
    const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
    
    if (__DEV__) {
      console.log(`=== MOBILE QUERY: ${url} ===`);
      console.log('Full URL:', fullUrl);
    }
    
    try {
      const res = await fetch(fullUrl, {
        credentials: "include",
      });

      if (__DEV__) {
        console.log('Response status:', res.status);
        console.log('Response ok:', res.ok);
      }
      
      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        if (__DEV__) {
          console.log('Returning null for 401 unauthorized');
        }
        return null;
      }

      await throwIfResNotOk(res);
      const data = await res.json();
      
      if (__DEV__) {
        console.log('Response data type:', typeof data);
        console.log('Response is array:', Array.isArray(data));
        if (Array.isArray(data)) {
          console.log('Array length:', data.length);
        }
        console.log('=== END MOBILE QUERY ===');
      }
      
      return data;
    } catch (error) {
      if (__DEV__) {
        console.error(`=== MOBILE QUERY ERROR: ${url} ===`);
        console.error('Error:', error);
        console.error('=== END QUERY ERROR ===');
      }
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes cache
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: 2,
    },
  },
});