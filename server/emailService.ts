import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY not set. Email functionality will be disabled.");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    await mailService.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

// Email verification for new user registration
export async function sendVerificationEmail(email: string, firstName: string, verificationToken: string) {
  const baseUrl = process.env.NODE_ENV === 'production' 
    ? 'https://your-app.replit.app' 
    : 'http://localhost:5000';
  
  const verificationUrl = `${baseUrl}/api/verify-email/${verificationToken}`;

  const msg = {
    to: email,
    from: 'noreply@fruitvend.com',
    subject: 'Verify Your FruitVend Account',
    html: `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🍎 FruitVend</h1>
          <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Fresh fruits from local growers</p>
        </div>
        
        <div style="padding: 40px 30px; background-color: #ffffff;">
          <h2 style="color: #1f2937; margin: 0 0 20px 0;">Welcome to FruitVend, ${firstName}!</h2>
          
          <p style="color: #4b5563; line-height: 1.6; margin: 0 0 20px 0;">
            Thank you for joining our community of fruit lovers! To complete your registration and start shopping for fresh, local produce, please verify your email address.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
                      color: white; 
                      padding: 16px 32px; 
                      text-decoration: none; 
                      border-radius: 8px; 
                      font-weight: bold; 
                      display: inline-block;
                      box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);">
              Verify My Email Address
            </a>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; line-height: 1.5; margin: 20px 0 0 0;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <span style="word-break: break-all; color: #10b981;">${verificationUrl}</span>
          </p>
          
          <p style="color: #6b7280; font-size: 14px; margin: 30px 0 0 0;">
            This verification link will expire in 24 hours. If you didn't create an account with FruitVend, you can safely ignore this email.
          </p>
        </div>
        
        <div style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 12px; margin: 0;">
            © 2025 FruitVend. Connect with local fruit growers in your community.
          </p>
        </div>
      </div>
    `,
  };

  try {
    if (process.env.SENDGRID_API_KEY) {
      await mailService.send(msg);
      console.log(`Verification email sent to ${email}`);
    } else {
      console.log(`Email would be sent to ${email} (SendGrid not configured)`);
    }
  } catch (error) {
    console.error('Error sending verification email:', error);
    throw error;
  }
}

// Welcome email after email verification
export async function sendWelcomeEmail(email: string, firstName: string) {
  const msg = {
    to: email,
    from: 'noreply@fruitvend.com',
    subject: 'Welcome to FruitVend! Your account is ready',
    html: `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🍎 FruitVend</h1>
          <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Fresh fruits from local growers</p>
        </div>
        
        <div style="padding: 40px 30px; background-color: #ffffff;">
          <h2 style="color: #1f2937; margin: 0 0 20px 0;">Welcome aboard, ${firstName}! 🎉</h2>
          
          <p style="color: #4b5563; line-height: 1.6; margin: 0 0 20px 0;">
            Your email has been verified and your FruitVend account is now active! You're all set to discover fresh, local fruits from growers in your community.
          </p>
          
          <div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 25px 0;">
            <h3 style="color: #059669; margin: 0 0 10px 0; font-size: 16px;">What you can do now:</h3>
            <ul style="color: #374151; margin: 0; padding-left: 20px;">
              <li style="margin-bottom: 8px;">🔍 Find local fruit vendors near you</li>
              <li style="margin-bottom: 8px;">🛒 Browse fresh seasonal produce</li>
              <li style="margin-bottom: 8px;">👥 Create team orders with family and friends</li>
              <li style="margin-bottom: 8px;">📦 Track your orders and delivery status</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NODE_ENV === 'production' ? 'https://your-app.replit.app' : 'http://localhost:5000'}" 
               style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
                      color: white; 
                      padding: 16px 32px; 
                      text-decoration: none; 
                      border-radius: 8px; 
                      font-weight: bold; 
                      display: inline-block;
                      box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);">
              Start Shopping Now
            </a>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; line-height: 1.5; margin: 30px 0 0 0;">
            Questions? We're here to help! Contact our support team or check out our FAQ section.
          </p>
        </div>
        
        <div style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 12px; margin: 0;">
            © 2025 FruitVend. Connect with local fruit growers in your community.
          </p>
        </div>
      </div>
    `,
  };

  try {
    if (process.env.SENDGRID_API_KEY) {
      await mailService.send(msg);
      console.log(`Welcome email sent to ${email}`);
    } else {
      console.log(`Welcome email would be sent to ${email} (SendGrid not configured)`);
    }
  } catch (error) {
    console.error('Error sending welcome email:', error);
    throw error;
  }
}

export async function sendVendorWelcomeEmail(vendorEmail: string, vendorName: string): Promise<boolean> {
  const emailParams: EmailParams = {
    to: vendorEmail,
    from: "fruitvend123@gmail.com",
    subject: "Welcome to FruitVend - Your Vendor Account is Active!",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
        <div style="background: linear-gradient(135deg, #22c55e, #059669); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🍎 Welcome to FruitVend!</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #059669; margin-top: 0;">Hello ${vendorName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            Congratulations! Your vendor account has been successfully created on FruitVend. 
            You're now part of our growing community of local fruit growers and vendors.
          </p>
          
          <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #0369a1; margin-top: 0;">What's Next?</h3>
            <ul style="color: #374151; line-height: 1.6;">
              <li>📦 Add your first products to start selling</li>
              <li>📊 Access your vendor dashboard to manage orders</li>
              <li>💬 Use our live chat support for any questions</li>
              <li>📈 Consider upgrading to a premium subscription for enhanced features</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/vendor-dashboard" 
               style="background: linear-gradient(135deg, #22c55e, #059669); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Access Your Dashboard
            </a>
          </div>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px;">
            <h3 style="color: #059669;">Need Help?</h3>
            <p style="color: #6b7280; line-height: 1.6;">
              Our support team is here to help you succeed. Contact us at:
              <br>
              📧 Email: <a href="mailto:fruitvend123@gmail.com" style="color: #059669;">fruitvend123@gmail.com</a>
              <br>
              📞 Phone: <a href="tel:+15557890123" style="color: #059669;">(555) 789-0123</a>
            </p>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px;">
          <p>Thank you for choosing FruitVend to grow your business!</p>
          <p>© 2025 FruitVend. All rights reserved.</p>
        </div>
      </div>
    `,
    text: `
Welcome to FruitVend!

Hello ${vendorName}!

Congratulations! Your vendor account has been successfully created on FruitVend. 
You're now part of our growing community of local fruit growers and vendors.

What's Next?
- Add your first products to start selling
- Access your vendor dashboard to manage orders
- Use our live chat support for any questions
- Consider upgrading to a premium subscription for enhanced features

Need Help?
Our support team is here to help you succeed:
Email: fruitvend123@gmail.com
Phone: (555) 789-0123

Thank you for choosing FruitVend to grow your business!
© 2025 FruitVend. All rights reserved.
    `
  };

  return await sendEmail(emailParams);
}

export async function sendOrderConfirmationEmail(
  customerEmail: string, 
  customerName: string, 
  orderDetails: any
): Promise<boolean> {
  const emailParams: EmailParams = {
    to: customerEmail,
    from: "fruitvend123@gmail.com",
    subject: `Order Confirmation #${orderDetails.id} - FruitVend`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
        <div style="background: linear-gradient(135deg, #22c55e, #059669); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🛒 Order Confirmed!</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #059669; margin-top: 0;">Thank you, ${customerName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            Your order has been confirmed and is being prepared by our local vendors. 
            You'll receive updates as your order progresses.
          </p>
          
          <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #0369a1; margin-top: 0;">Order Details</h3>
            <p style="color: #374151; margin: 5px 0;"><strong>Order Number:</strong> #${orderDetails.id}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Total Amount:</strong> $${orderDetails.total}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Status:</strong> ${orderDetails.status}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/orders" 
               style="background: linear-gradient(135deg, #22c55e, #059669); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Track Your Order
            </a>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px;">
          <p>Thank you for supporting local growers!</p>
          <p>© 2025 FruitVend. All rights reserved.</p>
        </div>
      </div>
    `,
    text: `
Order Confirmed!

Thank you, ${customerName}!

Your order has been confirmed and is being prepared by our local vendors.

Order Details:
- Order Number: #${orderDetails.id}
- Total Amount: $${orderDetails.total}
- Status: ${orderDetails.status}

Thank you for supporting local growers!
© 2025 FruitVend. All rights reserved.
    `
  };

  return await sendEmail(emailParams);
}