import bcrypt from 'bcryptjs';
import { storage } from './storage';
import { emailService } from './emailService';
import { nanoid } from 'nanoid';
import type { EmailSignup, EmailLogin } from '@shared/schema';

export class CustomAuthService {
  /**
   * Create a new user account with email and password
   */
  async signUp(signupData: EmailSignup) {
    try {
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(signupData.email);
      if (existingUser) {
        return {
          success: false,
          message: "An account with this email already exists"
        };
      }

      // Hash the password
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(signupData.password, saltRounds);

      // Generate unique user ID
      const userId = nanoid();

      // Create user account
      const userData = {
        id: userId,
        email: signupData.email,
        firstName: signupData.firstName,
        lastName: signupData.lastName,
        passwordHash,
        authProvider: 'email',
        emailVerified: false, // Email needs to be verified
        role: 'customer'
      };

      const user = await storage.createCustomUser(userData);

      // Send verification email
      try {
        await emailService.sendVerificationEmail(
          user.id,
          user.email!,
          user.firstName
        );
        console.log('Verification email sent for new custom user:', user.email);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Don't fail the signup if email fails
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          emailVerified: user.emailVerified
        },
        message: "Account created successfully! Please check your email to verify your account."
      };

    } catch (error) {
      console.error('Error creating user account:', error);
      return {
        success: false,
        message: "Failed to create account. Please try again."
      };
    }
  }

  /**
   * Authenticate user with email and password
   */
  async signIn(loginData: EmailLogin) {
    try {
      // Find user by email
      const user = await storage.getUserByEmail(loginData.email);
      if (!user) {
        return {
          success: false,
          message: "Invalid email or password"
        };
      }

      // Check if user uses email auth (not OAuth)
      if (user.authProvider !== 'email' || !user.passwordHash) {
        return {
          success: false,
          message: "This email is associated with a different sign-in method. Please use the OAuth login."
        };
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(loginData.password, user.passwordHash);
      if (!isPasswordValid) {
        return {
          success: false,
          message: "Invalid email or password"
        };
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          emailVerified: user.emailVerified,
          role: user.role,
          authProvider: user.authProvider
        },
        message: "Login successful"
      };

    } catch (error) {
      console.error('Error during sign in:', error);
      return {
        success: false,
        message: "Login failed. Please try again."
      };
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    try {
      const user = await storage.getUser(userId);
      if (!user || user.authProvider !== 'email' || !user.passwordHash) {
        return {
          success: false,
          message: "Password change not available for this account type"
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isCurrentPasswordValid) {
        return {
          success: false,
          message: "Current password is incorrect"
        };
      }

      // Hash new password
      const saltRounds = 12;
      const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await storage.updateUserPassword(userId, newPasswordHash);

      return {
        success: true,
        message: "Password updated successfully"
      };

    } catch (error) {
      console.error('Error changing password:', error);
      return {
        success: false,
        message: "Failed to change password. Please try again."
      };
    }
  }
}

export const customAuth = new CustomAuthService();