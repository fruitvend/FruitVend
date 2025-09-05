import React, { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Github, Mail, ArrowLeft, Loader2 } from 'lucide-react';

const emailSignupSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const emailSigninSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type EmailSignupForm = z.infer<typeof emailSignupSchema>;
type EmailSigninForm = z.infer<typeof emailSigninSchema>;

export default function CustomAuth() {
  const [, setLocation] = useLocation();
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isSignup, setIsSignup] = useState(true);
  const { toast } = useToast();
  
  // Simple state for signin form
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');

  const signupForm = useForm<EmailSignupForm>({
    resolver: zodResolver(emailSignupSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const signinForm = useForm<EmailSigninForm>({
    resolver: zodResolver(emailSigninSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const form = isSignup ? signupForm : signinForm;

  const signupMutation = useMutation({
    mutationFn: async (data: EmailSignupForm) => {
      return apiRequest('POST', '/api/auth/email-signup', {
        username: data.username,
        email: data.email,
        password: data.password,
      });
    },
    onSuccess: () => {
      toast({
        title: "Account Created!",
        description: "Please check your email to verify your account.",
      });
      setLocation('/verify-email');
    },
    onError: (error: any) => {
      toast({
        title: "Signup Failed",
        description: error.message || "An error occurred during signup.",
        variant: "destructive",
      });
    },
  });

  const signinMutation = useMutation({
    mutationFn: async (data: EmailSigninForm) => {
      return apiRequest('POST', '/api/auth/email-signin', {
        email: data.email,
        password: data.password,
      });
    },
    onSuccess: () => {
      toast({
        title: "Welcome Back!",
        description: "You have been signed in successfully.",
      });
      // Refresh the page to update auth state
      window.location.href = '/';
    },
    onError: (error: any) => {
      toast({
        title: "Sign In Failed",
        description: error.message || "Invalid email or password.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EmailSignupForm | EmailSigninForm) => {
    if (isSignup) {
      signupMutation.mutate(data as EmailSignupForm);
    } else {
      signinMutation.mutate(data as EmailSigninForm);
    }
  };

  const currentMutation = isSignup ? signupMutation : signinMutation;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Join FruitVend
          </CardTitle>
          <p className="text-gray-600 dark:text-gray-400">
            Connect with local fruit growers and vendors
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {!showEmailForm ? (
            <div className="space-y-3">
              {/* Google OAuth */}
              <Button 
                onClick={() => window.location.href = '/api/auth/google'}
                variant="outline" 
                className="w-full"
                data-testid="button-google-auth"
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </Button>

              {/* GitHub OAuth */}
              <Button 
                onClick={() => window.location.href = '/api/auth/github'}
                variant="outline" 
                className="w-full"
                data-testid="button-github-auth"
              >
                <Github className="mr-2 h-4 w-4" />
                Continue with GitHub
              </Button>

              {/* Apple OAuth */}
              <Button 
                onClick={() => window.location.href = '/api/auth/apple'}
                variant="outline" 
                className="w-full"
                data-testid="button-apple-auth"
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                </svg>
                Continue with Apple
              </Button>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or</span>
                </div>
              </div>

              {/* Email Form Toggle */}
              <Button 
                onClick={() => setShowEmailForm(true)}
                variant="outline" 
                className="w-full"
                data-testid="button-email-auth"
              >
                <Mail className="mr-2 h-4 w-4" />
                Continue with Email
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {isSignup ? 'Create Account' : 'Sign In'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {isSignup ? 'Join FruitVend with your email' : 'Welcome back to FruitVend'}
                </p>
              </div>

              {isSignup ? (
                <Form {...signupForm}>
                  <form onSubmit={signupForm.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={signupForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter your username"
                              data-testid="input-username"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input 
                              type="email"
                              placeholder="Enter your email"
                              data-testid="input-email"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input 
                              type="password"
                              placeholder="Enter your password"
                              data-testid="input-password"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input 
                              type="password"
                              placeholder="Confirm your password"
                              data-testid="input-confirm-password"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full bg-green-600 hover:bg-green-700"
                      disabled={signupMutation.isPending}
                      data-testid="button-submit-email-auth"
                    >
                      {signupMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                  </form>
                </Form>
              ) : (
                <div className="space-y-4">
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    if (signinEmail && signinPassword) {
                      signinMutation.mutate({ email: signinEmail, password: signinPassword });
                    }
                  }} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        placeholder="Enter your email"
                        value={signinEmail}
                        onChange={(e) => setSigninEmail(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2"
                        data-testid="input-email"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Password
                      </label>
                      <input
                        type="password"
                        placeholder="Enter your password"
                        value={signinPassword}
                        onChange={(e) => setSigninPassword(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2"
                        data-testid="input-password"
                        required
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full bg-green-600 hover:bg-green-700"
                      disabled={signinMutation.isPending}
                      data-testid="button-submit-email-auth"
                    >
                      {signinMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Signing In...
                        </>
                      ) : (
                        'Sign In'
                      )}
                    </Button>
                  </form>
                </div>
              )}

              <div className="text-center space-y-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setIsSignup(!isSignup);
                    // Reset both forms when toggling
                    signupForm.reset();
                    signinForm.reset();
                    // Reset simple signin state
                    setSigninEmail('');
                    setSigninPassword('');
                  }}
                  className="text-sm"
                  data-testid="button-toggle-signup-signin"
                >
                  {isSignup ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
                </Button>
                
                {!isSignup && (
                  <div>
                    <Link href="/forgot-password">
                      <Button variant="link" className="text-sm p-0 h-auto" data-testid="link-forgot-password">
                        Forgot your password?
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
              
              <Button 
                onClick={() => setShowEmailForm(false)}
                variant="ghost"
                className="w-full"
                data-testid="button-back-to-providers"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to login options
              </Button>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button 
              variant="ghost"
              onClick={() => setLocation('/')}
              className="w-full text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
              data-testid="button-back-home"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}