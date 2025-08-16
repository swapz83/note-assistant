# Microsoft To-Do Integration Setup Guide

This guide will help you set up Microsoft To-Do integration for your Note Assistant app.

## Prerequisites
- Azure account (free tier is sufficient)
- Microsoft To-Do account
- Your Note Assistant app running

## Step 1: Create Azure App Registration

### 1.1 Register the Application
1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Fill in the details:
   - **Name**: `Note Assistant - Microsoft To-Do Integration`
   - **Supported account types**: `Accounts in any organizational directory and personal Microsoft accounts`
   - **Redirect URI**: 
     - Platform: `Web`
     - URI: `http://localhost:3000/integrations/microsoft/callback`

### 1.2 Configure API Permissions
1. In your app registration, go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Choose **Delegated permissions**
5. Add these permissions:
   - `Tasks.ReadWrite` - Read and write user's tasks
   - `User.Read` - Sign in and read user profile
6. Click **Grant admin consent** (if you're an admin)

### 1.3 Create Client Secret
1. Go to **Certificates & secrets**
2. Click **New client secret**
3. Description: `Note Assistant Client Secret`
4. Expires: Choose appropriate duration (recommend 12 months)
5. Click **Add**
6. **IMPORTANT**: Copy the secret value immediately - you won't see it again!

### 1.4 Get Application Details
1. Go to **Overview** tab
2. Copy these values:
   - **Application (client) ID**
   - **Directory (tenant) ID** (optional for multi-tenant apps)

## Step 2: Configure Your Application

### 2.1 Update Environment Variables
Add these to your `.env` file:

```env
# Microsoft Graph API Configuration
MICROSOFT_CLIENT_ID=your-application-client-id-here
MICROSOFT_CLIENT_SECRET=your-client-secret-here
MICROSOFT_REDIRECT_URI=http://localhost:3000/integrations/microsoft/callback

# OpenAI Configuration (for action item detection)
OPENAI_API_KEY=your-openai-api-key-here

# Frontend URL (for OAuth redirects)
FRONTEND_URL=http://localhost:3001
```

### 2.2 Get OpenAI API Key (for Action Item Detection)
1. Go to [OpenAI Platform](https://platform.openai.com)
2. Create an account or log in
3. Navigate to **API Keys**
4. Create a new secret key
5. Copy the key to your `.env` file

## Step 3: Install Dependencies and Run Migrations

```bash
# Install new dependencies (if not already done)
npm install @azure/msal-node axios openai

# Run database migrations
npm run migrate

# Start your application
npm run dev
```

## Step 4: Test the Integration

### 4.1 Basic Test Flow
1. Start your backend: `npm run dev`
2. Start your frontend: `cd frontend && npm start`
3. Log in to your Note Assistant app
4. Go to the Dashboard
5. Click on the "Action Items" tab
6. Click "Connect Microsoft To-Do"
7. You should be redirected to Microsoft login
8. Log in with your Microsoft account
9. Grant permissions to the app
10. You should be redirected back to your dashboard

### 4.2 Test Action Item Detection
1. Create a new note
2. Add content like:
   ```
   Meeting notes from today:
   - Discussed project timeline
   - Need to follow up with Sarah about budget
   - ACTION: Schedule next team meeting for Friday
   - Review the proposal documents before Monday
   ```
3. Save the note
4. Go to Action Items tab
5. You should see detected action items (both explicit and AI-detected)

### 4.3 Test Microsoft To-Do Sync
1. Make sure you have action items detected
2. Click "Sync All to Microsoft To-Do"
3. Check your Microsoft To-Do app - you should see the tasks appear

## Step 5: Production Deployment

### 5.1 Update Redirect URIs
For production, update your Azure app registration:
1. Go to **Authentication** in your app registration
2. Add production redirect URI:
   - `https://yourdomain.com/integrations/microsoft/callback`

### 5.2 Update Environment Variables
```env
MICROSOFT_REDIRECT_URI=https://yourdomain.com/integrations/microsoft/callback
FRONTEND_URL=https://yourdomain.com
```

## API Endpoints Reference

### Action Items
- `GET /action-items` - Get user's action items
- `POST /action-items/process-note` - Extract action items from note
- `PATCH /action-items/:id/complete` - Mark action item as complete

### Microsoft To-Do Integration
- `GET /integrations/microsoft/auth-url` - Get OAuth authorization URL
- `GET /integrations/microsoft/callback` - OAuth callback handler
- `GET /integrations/microsoft/status` - Check integration status
- `POST /integrations/microsoft/sync/:id` - Sync specific action item
- `POST /integrations/microsoft/sync-all` - Sync all pending action items
- `DELETE /integrations/microsoft` - Revoke integration
- `GET /integrations/microsoft/task-lists` - Get user's task lists

## Troubleshooting

### Common Issues

1. **"Invalid redirect URI"**
   - Check that the redirect URI in Azure matches exactly: `http://localhost:3000/integrations/microsoft/callback`
   - Ensure no trailing slashes

2. **"Access denied" during OAuth**
   - Check API permissions are granted
   - Ensure user account has access to Microsoft To-Do

3. **"Token refresh failed"**
   - Check client secret is correct and not expired
   - Verify client ID matches

4. **"Action items not detected"**
   - Check OpenAI API key is valid
   - Ensure you have credits/usage available
   - Check note content has actionable items

5. **"Tasks not appearing in Microsoft To-Do"**
   - Check network connectivity
   - Verify user has Microsoft To-Do access
   - Check API permissions

### Debug Commands

```bash
# Test pgVector setup
npm run test-vector

# Check database migrations
npx knex migrate:status

# Test API endpoints
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" http://localhost:3000/action-items

# Check logs
npm run dev | grep -E "(action|microsoft|todo)"
```

## Security Considerations

1. **Client Secret**: Keep secure, never expose in frontend code
2. **Scopes**: Only request minimum required permissions
3. **Token Storage**: Tokens are encrypted in database
4. **Rate Limiting**: Implement rate limiting for production
5. **Audit Logging**: Consider logging OAuth events

## Features Available

✅ **Automatic Action Item Detection**
- Explicit markers (ACTION: ...)
- AI-powered implicit detection
- Context preservation

✅ **Microsoft To-Do Integration**
- OAuth 2.0 authentication
- Automatic task creation
- Bidirectional sync
- Multiple task lists support

✅ **Smart Features**
- Note-to-task linking
- Status synchronization
- Batch operations
- Error handling and retry

Your Note Assistant now has powerful action item detection and Microsoft To-Do integration! 🚀📝✅
