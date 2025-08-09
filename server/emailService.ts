import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable must be set");
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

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
      text: params.text || '',
      html: params.html || '',
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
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

export async function sendVendorOrderNotificationEmail(
  vendorEmail: string,
  vendorName: string,
  orderDetails: any,
  customerInfo: any,
  orderItems: any[]
): Promise<boolean> {
  const itemsHtml = orderItems.map(item => `
    <div style="border-bottom: 1px solid #e5e7eb; padding: 15px 0;">
      <div style="display: flex; justify-content: between; align-items: center;">
        <div>
          <h4 style="margin: 0; color: #374151; font-size: 16px;">${item.productName}</h4>
          <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">Quantity: ${item.quantity}</p>
        </div>
        <div style="text-align: right;">
          <p style="margin: 0; font-weight: bold; color: #059669;">$${item.price}</p>
        </div>
      </div>
    </div>
  `).join('');

  const totalVendorAmount = orderItems.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

  const emailParams: EmailParams = {
    to: vendorEmail,
    from: "fruitvend123@gmail.com",
    subject: `New Order Alert #${orderDetails.id} - Action Required`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
        <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🔔 New Order!</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #d97706; margin-top: 0;">Hello ${vendorName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            Great news! You have received a new order for your products. 
            Please review the details below and prepare the items for fulfillment.
          </p>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <h3 style="color: #92400e; margin-top: 0;">Order Information</h3>
            <p style="color: #374151; margin: 5px 0;"><strong>Order Number:</strong> #${orderDetails.id}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Customer:</strong> ${customerInfo.name}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Customer Email:</strong> ${customerInfo.email}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Order Date:</strong> ${new Date().toLocaleDateString()}</p>
            <p style="color: #374151; margin: 5px 0;"><strong>Your Earnings:</strong> $${totalVendorAmount.toFixed(2)}</p>
          </div>
          
          <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #0369a1; margin-top: 0;">Items to Prepare</h3>
            ${itemsHtml}
          </div>
          
          <div style="background: #ecfdf5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #065f46; margin-top: 0;">Next Steps</h3>
            <ol style="color: #374151; line-height: 1.6; margin: 0; padding-left: 20px;">
              <li>Review the order items above</li>
              <li>Prepare fresh, quality products</li>
              <li>Update order status in your vendor dashboard</li>
              <li>Contact customer if you have any questions</li>
            </ol>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/vendor-dashboard" 
               style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; margin-right: 10px;">
              Manage Order
            </a>
            <a href="mailto:${customerInfo.email}" 
               style="background: #374151; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Contact Customer
            </a>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px;">
          <p>Keep up the great work! Your customers appreciate fresh, local produce.</p>
          <p>© 2025 FruitVend. All rights reserved.</p>
        </div>
      </div>
    `,
    text: `
New Order Alert!

Hello ${vendorName}!

You have received a new order for your products.

Order Information:
- Order Number: #${orderDetails.id}
- Customer: ${customerInfo.name}
- Customer Email: ${customerInfo.email}
- Order Date: ${new Date().toLocaleDateString()}
- Your Earnings: $${totalVendorAmount.toFixed(2)}

Items to Prepare:
${orderItems.map(item => `- ${item.productName} (Qty: ${item.quantity}) - $${item.price}`).join('\n')}

Next Steps:
1. Review the order items above
2. Prepare fresh, quality products
3. Update order status in your vendor dashboard
4. Contact customer if you have any questions

Please visit your vendor dashboard to manage this order.

Keep up the great work! Your customers appreciate fresh, local produce.
© 2025 FruitVend. All rights reserved.
    `
  };

  return await sendEmail(emailParams);
}