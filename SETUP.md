# Setup Instructions

## Prerequisites

1. **Node.js 18+** installed
2. **Supabase Account** - Sign up at https://supabase.com if you don't have one
3. **Git** (optional, for version control)

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Create a Supabase Project

1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Fill in:
   - Project name: `building-compliance`
   - Database password: (choose a strong password)
   - Region: (choose closest to Ghana)
4. Wait for the project to be created (~2 minutes)

### 3. Get Your Supabase Credentials

1. Go to your project dashboard
2. Click on the **Settings** icon (gear) in the left sidebar
3. Go to **API** section
4. Copy these two values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (under Project API keys)

### 4. Configure Environment Variables

1. Open the `.env.local` file in the project root
2. Replace the placeholder values with your actual credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-actual-anon-key-here
```

**Important:** Never commit `.env.local` to git - it's already in `.gitignore`

### 5. Set Up the Database

1. Go to your Supabase project dashboard
2. Click on the **SQL Editor** icon in the left sidebar
3. Click **New Query**
4. Open the file `database/schema.sql` from this project
5. Copy ALL the content and paste it into the SQL Editor
6. Click **Run** (or press Ctrl+Enter)
7. Wait for the query to complete successfully

This will create:
- All database tables (users, projects, parcels, buildings, rules, checks, reports)
- PostGIS extension for spatial data
- Default compliance rules for Ghana Building Code
- Row Level Security (RLS) policies
- Helper functions for compliance checks

### 6. Verify Database Setup

In the Supabase dashboard:
1. Go to **Table Editor**
2. You should see these tables:
   - users
   - projects
   - parcels
   - buildings
   - rules (should have 7 default rules)
   - checks
   - reports

### 7. Start the Development Server

```bash
npm run dev
```

The app should now be running at http://localhost:3000

### 8. Create Your First Account

1. Open http://localhost:3000
2. Click "Get Started" or "Register"
3. Fill in your details:
   - Full Name
   - Email
   - Organization (optional)
   - Password
4. Click "Sign up"

You'll be automatically logged in and redirected to the dashboard.

## Troubleshooting

### Error: "Missing Supabase environment variables"

**Solution:** Make sure you've created the `.env.local` file with correct credentials and restarted the dev server.

### Error: "relation 'public.users' does not exist"

**Solution:** You haven't run the database schema. Follow Step 5 again.

### Error: "PostGIS extension is not available"

**Solution:** 
1. Go to Supabase Dashboard → Database → Extensions
2. Search for "postgis"
3. Enable it
4. Run the schema.sql again

### Error: "Invalid login credentials"

**Solution:** 
1. Go to Supabase Dashboard → Authentication → Users
2. Check if your user exists
3. You can manually verify the email or reset the password from there

### Build Error: "Type error" during `npm run build`

**Solution:** This is expected if environment variables are missing. Make sure `.env.local` is properly configured before building.

## Next Steps

Once the setup is complete:

1. **Create a Project**: Click "New Project" in the dashboard
2. **Draw Site Layout**: Use the map editor to draw parcels and buildings
3. **Run Compliance Check**: Click "Run Compliance Check" to analyze
4. **Generate Report**: View results and generate PDF reports

## Production Deployment

For deploying to production (Vercel recommended):

1. Push your code to GitHub
2. Import project to Vercel
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

See [README.md](README.md) for more details about the project.
