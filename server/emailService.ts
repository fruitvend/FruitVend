import sgMail from '@sendgrid/mail';
import crypto from 'crypto';
import { storage } from './storage';

// Initialize SendGrid
if (!process.env.SENDGRID_API_KEY) {
  console.warn('SENDGRID_API_KEY not found - email verification will not work');
} else {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export interface EmailVerificationResult {
  success: boolean;
  message: string;
  token?: string;
}

export class EmailService {
  async sendVendorWelcomeEmail(vendorEmail: string, vendorName: string): Promise<EmailVerificationResult> {
    try {
      if (!process.env.SENDGRID_API_KEY) {
        return { success: false, message: 'Email service not configured' };
      }

      const msg = {
        to: vendorEmail,
        from: { email: this.FROM_EMAIL, name: 'FruitVend Team' },
        subject: 'Welcome to FruitVend - Your vendor account is ready!',
        html: `<h1>Welcome ${vendorName}!</h1><p>Your vendor account has been created successfully.</p>`,
        text: `Welcome ${vendorName}! Your vendor account has been created successfully.`
      };

      await sgMail.send(msg);
      return { success: true, message: 'Welcome email sent successfully' };
    } catch (error) {
      console.error('Error sending vendor welcome email:', error);
      return { success: false, message: 'Failed to send welcome email' };
    }
  }

  async sendOrderConfirmationEmail(userEmail: string, orderDetails: any): Promise<EmailVerificationResult> {
    try {
      if (!process.env.SENDGRID_API_KEY) {
        return { success: false, message: 'Email service not configured' };
      }

      const msg = {
        to: userEmail,
        from: { email: this.FROM_EMAIL, name: 'FruitVend Team' },
        subject: 'Order Confirmation - FruitVend',
        html: `<h1>Order Confirmed!</h1><p>Your order has been placed successfully.</p>`,
        text: 'Your order has been placed successfully.'
      };

      await sgMail.send(msg);
      return { success: true, message: 'Order confirmation sent successfully' };
    } catch (error) {
      console.error('Error sending order confirmation:', error);
      return { success: false, message: 'Failed to send order confirmation' };
    }
  }

  async sendVendorOrderNotificationEmail(vendorEmail: string, orderDetails: any): Promise<EmailVerificationResult> {
    try {
      if (!process.env.SENDGRID_API_KEY) {
        return { success: false, message: 'Email service not configured' };
      }

      const msg = {
        to: vendorEmail,
        from: { email: this.FROM_EMAIL, name: 'FruitVend Team' },
        subject: 'New Order Received - FruitVend',
        html: `<h1>New Order!</h1><p>You have received a new order.</p>`,
        text: 'You have received a new order.'
      };

      await sgMail.send(msg);
      return { success: true, message: 'Vendor notification sent successfully' };
    } catch (error) {
      console.error('Error sending vendor notification:', error);
      return { success: false, message: 'Failed to send vendor notification' };
    }
  }
  private readonly FROM_EMAIL = 'noreply@fruitvend.com';
  private readonly VERIFICATION_URL_BASE = process.env.NODE_ENV === 'production' 
    ? 'https://fruitvend.com'
    : `https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}`;

  async sendVerificationEmail(userId: string, email: string, firstName?: string): Promise<EmailVerificationResult> {
    try {
      console.log('=== SENDING VERIFICATION EMAIL ===');
      console.log('User ID:', userId);
      console.log('Email:', email);
      console.log('Environment:', process.env.NODE_ENV);
      
      if (!process.env.SENDGRID_API_KEY) {
        console.error('SendGrid API key not configured');
        return {
          success: false,
          message: 'Email service not configured'
        };
      }

      // Generate secure verification token
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Store token in database
      await storage.createEmailVerificationToken({
        userId,
        token,
        email,
        expiresAt
      });

      // Create verification URL
      const verificationUrl = `${this.VERIFICATION_URL_BASE}/verify-email?token=${token}`;

      // Prepare email content
      const name = firstName ? ` ${firstName}` : '';
      const msg = {
        to: email,
        from: {
          email: this.FROM_EMAIL,
          name: 'FruitVend Team'
        },
        subject: 'Welcome to FruitVend - Please verify your email',
        html: this.getWelcomeEmailTemplate(name, verificationUrl),
        text: this.getWelcomeEmailText(name, verificationUrl)
      };

      // Send email
      await sgMail.send(msg);
      
      console.log('Verification email sent successfully to:', email);
      console.log('Verification URL:', verificationUrl);
      
      return {
        success: true,
        message: 'Verification email sent successfully',
        token
      };

    } catch (error) {
      console.error('Error sending verification email:', error);
      return {
        success: false,
        message: 'Failed to send verification email'
      };
    }
  }

  async verifyEmail(token: string): Promise<{ success: boolean; message: string; userId?: string }> {
    try {
      console.log('=== VERIFYING EMAIL TOKEN ===');
      console.log('Token:', token);

      const verificationToken = await storage.getEmailVerificationToken(token);
      
      if (!verificationToken) {
        console.log('Token not found or expired');
        return {
          success: false,
          message: 'Invalid or expired verification token'
        };
      }

      // Mark email as verified
      await storage.markEmailAsVerified(verificationToken.userId);
      
      // Mark token as used
      await storage.deleteEmailVerificationToken(verificationToken.id);

      console.log('Email verified successfully for user:', verificationToken.userId);
      
      return {
        success: true,
        message: 'Email verified successfully',
        userId: verificationToken.userId
      };

    } catch (error) {
      console.error('Error verifying email:', error);
      return {
        success: false,
        message: 'Failed to verify email'
      };
    }
  }

  private getWelcomeEmailTemplate(name: string, verificationUrl: string): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to FruitVend</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f8f9fa;
            }
            .container {
                background: white;
                padding: 40px;
                border-radius: 12px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
            }
            .logo {
                font-size: 32px;
                font-weight: bold;
                color: #059669;
                margin-bottom: 10px;
            }
            .title {
                font-size: 24px;
                color: #1f2937;
                margin-bottom: 20px;
            }
            .content {
                font-size: 16px;
                color: #4b5563;
                margin-bottom: 30px;
            }
            .button {
                display: inline-block;
                background: linear-gradient(135deg, #059669 0%, #10b981 100%);
                color: white;
                text-decoration: none;
                padding: 16px 32px;
                border-radius: 8px;
                font-weight: 600;
                font-size: 16px;
                text-align: center;
                margin: 20px 0;
                box-shadow: 0 4px 6px rgba(5, 150, 105, 0.3);
            }
            .button:hover {
                background: linear-gradient(135deg, #047857 0%, #059669 100%);
            }
            .footer {
                text-align: center;
                font-size: 14px;
                color: #6b7280;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e5e7eb;
            }
            .features {
                background: #f3f4f6;
                padding: 20px;
                border-radius: 8px;
                margin: 20px 0;
            }
            .feature {
                display: flex;
                align-items: center;
                margin: 10px 0;
            }
            .feature-icon {
                color: #059669;
                margin-right: 10px;
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">🍎 FruitVend</div>
                <h1 class="title">Welcome to FruitVend${name}!</h1>
            </div>

            <div class="content">
                <p>Thank you for joining FruitVend, the premier marketplace connecting you with local fruit growers and vendors. We're excited to have you as part of our community!</p>
                
                <p><strong>To complete your account setup, please verify your email address by clicking the button below:</strong></p>
            </div>

            <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">Verify My Email Address</a>
            </div>

            <div class="features">
                <h3 style="color: #1f2937; margin-top: 0;">What you can do with FruitVend:</h3>
                <div class="feature">
                    <span class="feature-icon">🌱</span>
                    <span>Discover fresh, local produce from verified vendors</span>
                </div>
                <div class="feature">
                    <span class="feature-icon">🚚</span>
                    <span>Enjoy convenient delivery and pickup options</span>
                </div>
                <div class="feature">
                    <span class="feature-icon">👥</span>
                    <span>Manage team purchases for your organization</span>
                </div>
                <div class="feature">
                    <span class="feature-icon">⭐</span>
                    <span>Rate and review vendors and products</span>
                </div>
            </div>

            <div class="content">
                <p><strong>This verification link will expire in 24 hours</strong>, so please verify your email soon to start exploring fresh, local produce!</p>
                
                <p>If the button above doesn't work, copy and paste this link into your browser:</p>
                <p style="word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 4px; font-family: monospace;">${verificationUrl}</p>
            </div>

            <div class="footer">
                <p>If you didn't create an account with FruitVend, you can safely ignore this email.</p>
                <p>© 2025 FruitVend. Connecting communities with fresh, local produce.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  private getWelcomeEmailText(name: string, verificationUrl: string): string {
    return `
Welcome to FruitVend${name}!

Thank you for joining FruitVend, the premier marketplace connecting you with local fruit growers and vendors.

To complete your account setup, please verify your email address by visiting this link:
${verificationUrl}

What you can do with FruitVend:
• Discover fresh, local produce from verified vendors
• Enjoy convenient delivery and pickup options  
• Manage team purchases for your organization
• Rate and review vendors and products

This verification link will expire in 24 hours, so please verify your email soon!

If you didn't create an account with FruitVend, you can safely ignore this email.

© 2025 FruitVend. Connecting communities with fresh, local produce.
    `;
  }
}

export const emailService = new EmailService();