# Setup Guide - Meet in the Middle

This guide will walk you through setting up the Meet in the Middle application on your local machine for development or deployment.

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js** (version 18.0 or higher)
- **npm**, **yarn**, or **pnpm** (package manager)
- **Git** (for cloning the repository)
- A **Supabase account** (free tier available)

## 🛠️ Required API Keys

This application requires several API keys to function properly:

1. **OpenCage Geocoding API** - For location search and geocoding
   - Sign up at: https://opencagedata.com/
   - Free tier: 2,500 requests/day

2. **OpenRouteService API** - For travel time calculations
   - Sign up at: https://openrouteservice.org/
   - Free tier: 2,000 requests/day

3. **Supabase Project** - For backend functions and database
   - Sign up at: https://supabase.com/
   - Free tier includes all necessary features

## 📦 Installation Steps

### 1. Clone the Repository

```bash
git clone <repository-url>
cd meet-in-the-middle
```

### 2. Install Dependencies

Choose your preferred package manager:

```bash
# Using npm
npm install

# Using yarn
yarn install

# Using pnpm
pnpm install
```

### 3. Core Package Dependencies

The application uses the following key packages (automatically installed):

#### **Frontend Dependencies**
```json
{
  "react": "^18.0.0",
  "react-dom": "^18.0.0",
  "typescript": "^5.0.0",
  "leaflet": "^1.9.4",
  "lucide-react": "latest",
  "class-variance-authority": "latest",
  "clsx": "latest",
  "tailwind-merge": "latest"
}
```

#### **UI Components (shadcn/ui)**
The project includes a complete set of shadcn/ui components:
- Form controls (input, button, select, checkbox, etc.)
- Layout components (card, sheet, dialog, etc.)
- Feedback components (alert, toast, progress, etc.)
- Navigation components (tabs, breadcrumb, pagination, etc.)

#### **Development Dependencies**
```json
{
  "@types/react": "^18.0.0",
  "@types/react-dom": "^18.0.0",
  "@types/leaflet": "^1.9.0",
  "tailwindcss": "^4.0.0",
  "vite": "latest",
  "eslint": "latest",
  "prettier": "latest"
}
```

## 🔧 Environment Configuration

### 1. Create Environment Variables

Create a `.env.local` file in your project root:

```bash
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# API Keys
OPENCAGE_API_KEY=your_opencage_api_key
OPENROUTE_API_KEY=your_openroute_api_key
```

### 2. Supabase Setup

#### A. Create a New Supabase Project
1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Choose your organization and fill in project details
4. Wait for the project to be created (2-3 minutes)

#### B. Get Your Supabase Credentials
1. Go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** → `SUPABASE_URL`
   - **anon public key** → `SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY`

#### C. Deploy Supabase Functions
Deploy the backend functions to your Supabase project:

```bash
# Install Supabase CLI if you haven't already
npm install -g supabase

# Login to Supabase
supabase login

# Link your project (use your project reference ID)
supabase link --project-ref YOUR_PROJECT_REF

# Deploy functions
supabase functions deploy server
```

### 3. API Key Configuration

#### A. OpenCage API Setup
1. Visit https://opencagedata.com/
2. Create a free account
3. Go to your dashboard and copy your API key
4. Add it to your `.env.local` as `OPENCAGE_API_KEY`

#### B. OpenRouteService Setup
1. Visit https://openrouteservice.org/
2. Create a free account
3. Go to your dashboard and create a new API key
4. Add it to your `.env.local` as `OPENROUTE_API_KEY`

## 🚀 Running the Application

### Development Mode

```bash
# Using npm
npm run dev

# Using yarn
yarn dev

# Using pnpm
pnpm dev
```

The application will start on `http://localhost:3000` (or the next available port).

### Production Build

```bash
# Build the application
npm run build

# Preview the production build
npm run preview
```

## 📁 Project Structure

Understanding the project structure:

```
├── App.tsx                 # Main application component
├── components/             # React components
│   ├── LocationInput.tsx   # Location search input
│   ├── MapDisplay.tsx      # Interactive map component
│   ├── PlacesList.tsx      # Nearby places list
│   └── ui/                 # shadcn/ui components
├── styles/
│   └── globals.css         # Tailwind CSS and custom styles
├── supabase/
│   └── functions/
│       └── server/         # Supabase Edge Functions
├── utils/
│   └── supabase/          # Supabase configuration
└── guidelines/            # Development guidelines
```

## 🔍 Troubleshooting

### Common Issues

#### **1. API Key Errors**
```
Error: Geocoding failed / Places not loading
```
**Solution**: Verify your API keys are correctly set in `.env.local` and have sufficient quota.

#### **2. Supabase Connection Issues**
```
Error: Failed to fetch from Supabase functions
```
**Solution**: 
- Check your Supabase URL and keys
- Ensure functions are deployed: `supabase functions deploy server`
- Verify your project is linked: `supabase link --project-ref YOUR_REF`

#### **3. Map Not Loading**
```
Error: Leaflet map not displaying
```
**Solution**: 
- Check browser console for JavaScript errors
- Ensure Leaflet CSS is loading properly
- Verify internet connection for tile loading

#### **4. Location Search Not Working**
```
Error: No autocomplete suggestions
```
**Solution**:
- Verify OpenCage API key is valid and has quota
- Check network connectivity
- Ensure the geocoding endpoint is accessible

### **5. Package Installation Issues**

If you encounter package installation problems:

```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules
rm package-lock.json
npm install

# For yarn
yarn cache clean
rm -rf node_modules
rm yarn.lock
yarn install
```

## 🌐 Deployment Options

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push

### Netlify
1. Connect your repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Add environment variables

### Self-Hosted
1. Build the application: `npm run build`
2. Serve the `dist` folder with any static file server
3. Ensure environment variables are available at runtime

## 📊 Performance Optimization

### Production Considerations

1. **API Rate Limits**: Monitor your API usage to avoid hitting limits
2. **Caching**: Implement caching strategies for frequently accessed data
3. **Bundle Size**: Keep dependencies minimal for faster loading
4. **Error Monitoring**: Set up error tracking for production issues

### Recommended Settings

```bash
# .env.production
NODE_ENV=production
VITE_APP_ENV=production
```

## 🔒 Security Considerations

1. **API Keys**: Never commit API keys to version control
2. **Environment Variables**: Use proper environment variable management
3. **CORS**: Configure CORS settings in Supabase for your domain
4. **Rate Limiting**: Implement rate limiting on your Supabase functions

## 📚 Additional Resources

- **React Documentation**: https://react.dev/
- **Tailwind CSS**: https://tailwindcss.com/
- **shadcn/ui**: https://ui.shadcn.com/
- **Leaflet**: https://leafletjs.com/
- **Supabase**: https://supabase.com/docs

## 🆘 Getting Help

If you encounter issues not covered in this guide:

1. Check the browser console for error messages
2. Verify all environment variables are set correctly
3. Ensure all required API keys have sufficient quota
4. Check that Supabase functions are deployed and accessible

---

**Happy coding! 🚀**