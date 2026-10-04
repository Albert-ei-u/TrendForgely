# TrendForgely Backend Setup

## Prerequisites
1. A Supabase account (https://supabase.com)
2. Node.js 18+ installed

## Step 1: Create a Supabase Project

1. Go to https://supabase.com and create a new project
2. Save your project URL and anon key (found in Settings > API)
3. Save your service role key (found in Settings > API)

## Step 2: Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:
```
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Step 3: Set Up the Database

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor > New Query
3. Copy and paste the contents of `supabase/migrations/000001_init_schema.sql`
4. Run the query to create all tables, policies, and storage buckets

## Step 4: Deploy Edge Functions

1. Install the Supabase CLI:
   ```bash
   # Windows (using npm)
   npm install -g supabase
   
   # Or using Scoop
   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
   scoop install supabase
   ```

2. Login to Supabase:
   ```bash
   supabase login
   ```

3. Link your project:
   ```bash
   supabase link --project-ref your-project-id
   ```

4. Deploy the functions:
   ```bash
   supabase functions deploy ai-content-generate
   supabase functions deploy stripe-webhook
   supabase functions deploy trending-scraper
   supabase functions deploy content-export
   ```

## Step 5: Set Up Edge Function Secrets

In your Supabase project dashboard:
1. Go to Edge Functions > Secrets
2. Add the following secrets:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `STRIPE_SECRET_KEY` (if using Stripe)
   - `STRIPE_WEBHOOK_SECRET` (if using Stripe)
   - `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` (for AI content generation)

## Step 6: Set Up Stripe (Optional)

1. Create a Stripe account at https://stripe.com
2. Get your API keys from Stripe Dashboard
3. Set up a webhook endpoint pointing to your deployed `stripe-webhook` function
4. Enable the following events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

## Backend Architecture

### Database Tables
- `users` - User profiles and subscription info
- `content` - User-created content
- `tags` - Content tags
- `content_tags` - Junction table for content-tag relationships
- `trending_topics` - Trending topics with scores
- `subscriptions` - User subscription data

### Edge Functions
- `ai-content-generate` - Generate AI content
- `stripe-webhook` - Handle Stripe payment events
- `trending-scraper` - Collect trending topics
- `content-export` - Export content to various formats

### Storage Buckets
- `avatars` - User profile pictures
- `content-media` - Content images/videos
- `thumbnails` - Generated content thumbnails
- `exports` - Exported content files
