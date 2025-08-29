import React, { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, Mail, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';

export default function VerifyEmail() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute('/verify-email');
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [verificationStatus, setVerificationStatus] = useState<'loading' | 'success' | 'error' | 'expired' | null>(null);
  const [message, setMessage] = useState('');
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    // Check URL params for verification result (from backend redirect)
    const urlParams = new URLSearchParams(window.location.search);
    const verified = urlParams.get('verified');
    const urlMessage = urlParams.get('message');

    if (verified === 'true') {
      setVerificationStatus('success');
      setMessage(urlMessage || 'Email verified successfully!');
      toast({
        title: "Email Verified!",
        description: "Your email has been successfully verified. Welcome to FruitVend!",
      });
    } else if (verified === 'false') {
      setVerificationStatus('error');
      setMessage(urlMessage || 'Email verification failed');
      toast({
        title: "Verification Failed",
        description: urlMessage || 'There was an issue verifying your email',
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleResendVerification = async () => {
    if (!isAuthenticated || !user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to resend verification email",
        variant: "destructive",
      });
      setLocation('/');
      return;
    }

    setIsResending(true);
    try {
      await apiRequest("POST", "/api/resend-verification");
      toast({
        title: "Verification Email Sent",
        description: "Please check your email for the verification link",
      });
    } catch (error: any) {
      console.error('Error resending verification email:', error);
      toast({
        title: "Failed to Send Email",
        description: error.message || "There was an error sending the verification email",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  const getStatusIcon = () => {
    switch (verificationStatus) {
      case 'success':
        return <CheckCircle className="h-12 w-12 text-green-500" />;
      case 'error':
      case 'expired':
        return <XCircle className="h-12 w-12 text-red-500" />;
      case 'loading':
        return <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />;
      default:
        return <Mail className="h-12 w-12 text-blue-500" />;
    }
  };

  const getTitle = () => {
    switch (verificationStatus) {
      case 'success':
        return 'Email Verified!';
      case 'error':
        return 'Verification Failed';
      case 'expired':
        return 'Link Expired';
      case 'loading':
        return 'Verifying Email...';
      default:
        return 'Email Verification';
    }
  };

  const getDescription = () => {
    if (message) return message;
    
    switch (verificationStatus) {
      case 'success':
        return 'Your email has been successfully verified. You can now access all FruitVend features.';
      case 'error':
        return 'There was an issue verifying your email. The link may be invalid or expired.';
      case 'expired':
        return 'The verification link has expired. Please request a new verification email.';
      case 'loading':
        return 'Please wait while we verify your email address...';
      default:
        return 'Check your email for a verification link to complete your account setup.';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-4">
            {getStatusIcon()}
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {getTitle()}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-6">
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            {getDescription()}
          </p>

          {verificationStatus === 'success' && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                  Welcome to FruitVend! 🎉
                </h3>
                <p className="text-sm text-green-700 dark:text-green-300">
                  You can now explore fresh local produce, connect with vendors, and manage team purchases.
                </p>
              </div>
              <Button 
                onClick={() => setLocation('/')}
                className="w-full"
                data-testid="button-continue"
              >
                Continue to FruitVend
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          {(verificationStatus === 'error' || verificationStatus === 'expired' || (!verificationStatus && isAuthenticated)) && (
            <div className="space-y-4">
              <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                <h3 className="font-semibold text-orange-800 dark:text-orange-200 mb-2">
                  Need a new verification link?
                </h3>
                <p className="text-sm text-orange-700 dark:text-orange-300">
                  We can send you a fresh verification email if the previous one expired or didn't work.
                </p>
              </div>
              
              <Button 
                onClick={handleResendVerification}
                disabled={isResending || !isAuthenticated}
                variant="outline"
                className="w-full"
                data-testid="button-resend-verification"
              >
                {isResending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Resend Verification Email
                  </>
                )}
              </Button>
            </div>
          )}

          {!isAuthenticated && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                  Need to log in?
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Log in to your account to resend verification emails or access your dashboard.
                </p>
              </div>
              
              <Button 
                onClick={() => window.location.href = '/api/login'}
                className="w-full"
                data-testid="button-login"
              >
                Log In to FruitVend
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button 
              variant="ghost"
              onClick={() => setLocation('/')}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
              data-testid="button-back-home"
            >
              Back to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}