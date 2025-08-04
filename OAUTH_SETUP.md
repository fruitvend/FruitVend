# OAuth Setup Guide for FruitVend

This guide explains how to obtain OAuth credentials for Google, Twitter, and Apple authentication.

## 🔧 Quick Setup Instructions

After obtaining the credentials below, add them to your Replit Secrets:

1. Go to your Replit project
2. Click on "Secrets" in the left sidebar
3. Add the following environment variables:

```
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
TWITTER_CONSUMER_KEY=your_twitter_consumer_key_here
TWITTER_CONSUMER_SECRET=your_twitter_consumer_secret_here
```

## 🟦 Google OAuth Setup

### Step 1: Create a Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Create Project" or select an existing project
3. Enable the Google+ API and Google OAuth2 API

### Step 2: Configure OAuth Consent Screen
1. Go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type
3. Fill in required fields:
   - App name: "FruitVend"
   - User support email: your email
   - Developer contact: your email
4. Add scopes: `../auth/userinfo.email` and `../auth/userinfo.profile`
5. Add test users (optional for testing)

### Step 3: Create OAuth Credentials
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Choose "Web application"
4. Add authorized redirect URIs:
   - `https://your-replit-url.replit.dev/api/auth/google/callback`
   - `http://localhost:5000/api/auth/google/callback` (for local testing)
5. Copy the Client ID and Client Secret

## 🐦 Twitter OAuth Setup

### Step 1: Create a Twitter Developer Account
1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Apply for a developer account (may require approval)
3. Create a new project/app

### Step 2: Configure App Settings
1. In your Twitter app dashboard, go to "Settings"
2. Enable "3-legged OAuth"
3. Add callback URLs:
   - `https://your-replit-url.replit.dev/api/auth/twitter/callback`
   - `http://localhost:5000/api/auth/twitter/callback`
4. Request email access in permissions (required for user identification)

### Step 3: Get API Keys
1. Go to "Keys and tokens" tab
2. Copy the "API Key" (Consumer Key) and "API Secret Key" (Consumer Secret)

## 🍎 Apple OAuth Setup (Optional)

### Step 1: Apple Developer Account
1. Go to [Apple Developer Portal](https://developer.apple.com/)
2. Sign in with your Apple ID (requires paid developer account)

### Step 2: Create App ID and Service ID
1. Go to "Certificates, Identifiers & Profiles"
2. Create an App ID for your application
3. Create a Services ID for Sign in with Apple
4. Configure the Services ID with your domain and redirect URL

### Step 3: Generate Keys
1. Create a new key with "Sign in with Apple" enabled
2. Download the private key file
3. Note the Key ID and Team ID

## 🔄 Callback URLs

Make sure to use the correct callback URLs for each provider:

- **Google**: `/api/auth/google/callback`
- **Twitter**: `/api/auth/twitter/callback`
- **Apple**: `/api/auth/apple/callback`

## 🧪 Testing

1. Add the credentials to your Replit Secrets
2. Restart your application
3. Go to `/auth` page and test each OAuth provider
4. Check that users are created correctly in your database

## 🔒 Security Notes

- Never commit OAuth secrets to your code repository
- Use environment variables for all sensitive credentials
- Regularly rotate your OAuth secrets
- Monitor OAuth usage in each provider's dashboard

## 🛠️ Current Implementation Status

✅ **Google OAuth**: Fully configured and ready to use
✅ **Twitter OAuth**: Fully configured and ready to use  
⚠️ **Apple OAuth**: Basic structure in place, needs credentials
✅ **Replit Auth**: Available as fallback option

The authentication system will automatically enable each provider when you add its credentials to your environment variables.