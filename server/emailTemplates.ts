// Email template functions for consistent branding

export function getEmailHeader(): string {
  return `
    <div style="background: linear-gradient(135deg, #22c55e, #059669); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
      <h1 style="color: white; margin: 0; font-size: 28px;">🍎 FruitVend</h1>
    </div>
  `;
}

export function getEmailFooter(): string {
  return `
    <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px;">
      <p>Thank you for choosing FruitVend!</p>
      <p>© 2025 FruitVend. All rights reserved.</p>
      <p style="margin-top: 15px;">
        📧 <a href="mailto:fruitvend123@gmail.com" style="color: #059669;">fruitvend123@gmail.com</a> | 
        📞 <a href="tel:+15557890123" style="color: #059669;">(555) 789-0123</a>
      </p>
    </div>
  `;
}

export function getEmailContainer(content: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
      ${getEmailHeader()}
      <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        ${content}
      </div>
      ${getEmailFooter()}
    </div>
  `;
}