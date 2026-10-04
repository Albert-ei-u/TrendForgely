# TrendForgely System Design & Architecture

## 1. System Overview

TrendForgely is an AI-powered content creation platform that allows users to:

- Discover trending content
- Create and edit content in a studio environment
- Export and monetize their creations

## 2. System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────┐
│                  Client Layer                    │
│              (Next.js 14 App Router)             │
└───────────────────┬─────────────────────────────┘
                    │ HTTPS / WebSockets
                    ▼
┌─────────────────────────────────────────────────┐
│               Supabase Backend                   │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────┐ │
│  │   Supabase   │ │  PostgreSQL  │ │ Storage  │ │
│  │     Auth     │ │   Database   │ │  Buckets │ │
│  └──────┬───────┘ └──────┬───────┘ └─────┬────┘ │
│         │                │               │      │
│  ┌──────▼───────┐ ┌──────▼───────┐ ┌──────▼───────┐ │
│  │ Edge Functions│ │  Realtime    │ │  PostgREST   │ │
│  │ (AI, Webhooks)│ │  Subscriptions│ │  REST API   │ │
│  └──────────────┘ └──────────────┘ └──────────────┘ │
└─────────────────────────────────────────────────┘
                    │
                    ▼
         ┌──────────────────┐
         │   External APIs  │
         │  (Stripe, AI)    │
         └──────────────────┘
```

### 2.1 Client Layer (Next.js)

- **Framework**: Next.js 14+ with App Router
- **Styling**: Tailwind CSS
- **State Management**: React Context API / Zustand
- **UI Components**: shadcn/ui or similar component library
- **Pages/Routes**:
  - `/` - Landing Page
  - `/feed` - Trending Feed
  - `/studio` - Content Studio
  - `/studio/advanced` - Advanced Content Studio
  - `/checkout` - Checkout & Export
  - `/about` - About Us
  - `/auth/*` - Authentication pages

### 2.2 Backend Layer (Supabase)

#### 2.2.1 Supabase Auth

- **Purpose**: User authentication and session management
- **Features**:
  - Email/password authentication
  - Social login providers (Google, Twitter/X, GitHub)
  - Magic link authentication
  - JWT-based session management
  - Row Level Security (RLS) integration

#### 2.2.2 PostgreSQL Database

- **Purpose**: Primary data store for all application data
- **Features**:
  - Full PostgreSQL capabilities
  - Row Level Security (RLS) for data access control
  - Triggers and functions for business logic
  - Foreign data wrappers for external integrations

#### 2.2.3 Supabase Storage

- **Purpose**: Media file storage (images, videos, documents)
- **Buckets**:
  - `avatars` - User profile pictures
  - `content-media` - Content assets (images, videos)
  - `thumbnails` - Generated content thumbnails
  - `exports` - Exported content files

#### 2.2.4 Edge Functions (Deno)

- **Purpose**: Serverless functions for complex business logic and external integrations
- **Functions**:
  - `ai-content-generate` - Generate content using AI APIs
  - `stripe-webhook` - Handle Stripe payment events
  - `trending-scraper` - Fetch and process trending topics
  - `content-export` - Generate export files (PDF, PNG)
  - `thumbnail-generator` - Create thumbnails from content

#### 2.2.5 PostgREST API

- **Purpose**: Auto-generated REST API from PostgreSQL schema
- **Endpoints**:
  - `/rest/v1/users` - User profiles
  - `/rest/v1/content` - Content items
  - `/rest/v1/trending_topics` - Trending topics
  - `/rest/v1/subscriptions` - Subscription data

#### 2.2.6 Realtime

- **Purpose**: Real-time data synchronization
- **Channels**:
  - `trending_feed` - Real-time trending topic updates
  - `content_updates` - Content change notifications

## 3. Database Schema (Supabase PostgreSQL)

### 3.1 Database Relationships Diagram

```
auth.users ──┐
             │ 1
             │
             ▼
           users ──┐
                   │ 1
                   │
                   ├─┬─ content
                   │ │
                   │ └─ content_tags ── tags
                   │
                   └─ subscriptions
                          │
                          └─ stripe_customers

trending_topics (independent)
```

### 3.2 Core Tables

#### 3.2.1 Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
  stripe_customer_id TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

#### 3.2.2 Content Table

```sql
CREATE TABLE content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  content_data JSONB NOT NULL,
  thumbnail_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  visibility TEXT DEFAULT 'private' CHECK (visibility IN ('private', 'public', 'unlisted')),
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE content ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own content"
  ON content FOR SELECT
  USING (auth.uid() = user_id OR visibility = 'public');

CREATE POLICY "Users can create their own content"
  ON content FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own content"
  ON content FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own content"
  ON content FOR DELETE
  USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_content_user_id ON content(user_id);
CREATE INDEX idx_content_status ON content(status);
CREATE INDEX idx_content_created_at ON content(created_at DESC);

-- Trigger for updated_at
CREATE TRIGGER update_content_updated_at BEFORE UPDATE ON content
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

#### 3.2.3 Tags Table

```sql
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 3.2.4 Content Tags Junction Table

```sql
CREATE TABLE content_tags (
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, tag_id)
);
```

#### 3.2.5 Trending Topics Table

```sql
CREATE TABLE trending_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  source TEXT,
  category TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_trending_score ON trending_topics(score DESC);
CREATE INDEX idx_trending_created_at ON trending_topics(created_at DESC);

-- Trigger for updated_at
CREATE TRIGGER update_trending_updated_at BEFORE UPDATE ON trending_topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

#### 3.2.6 Subscriptions Table

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'trialing')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, status)
);

-- Enable RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- Trigger for updated_at
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## 4. Edge Functions Architecture

### 4.1 Function: ai-content-generate

```typescript
// supabase/functions/ai-content-generate/index.ts
import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  const { prompt, contentId, userId } = await req.json();

  // Call AI API (OpenAI, Anthropic, etc.)
  const aiResponse = await callAiApi(prompt);

  // Save generated content to database
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  await supabase
    .from("content")
    .update({ content_data: aiResponse })
    .eq("id", contentId)
    .eq("user_id", userId);

  return new Response(JSON.stringify({ success: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

### 4.2 Function: stripe-webhook

```typescript
// supabase/functions/stripe-webhook/index.ts
import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.11.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);

serve(async (req) => {
  const signature = req.headers.get("stripe-signature")!;
  const body = await req.text();

  const event = stripe.webhooks.constructEvent(
    body,
    signature,
    Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
  );

  // Handle event types
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutComplete(event.data.object);
      break;
    case "customer.subscription.updated":
      await handleSubscriptionUpdate(event.data.object);
      break;
    // ... other event types
  }

  return new Response(JSON.stringify({ received: true }));
});
```

### 4.3 Function: trending-scraper

- Scheduled function (runs hourly via Supabase cron)
- Fetches trending topics from various sources (Twitter/X, Reddit, news APIs)
- Calculates trending scores
- Updates `trending_topics` table

### 4.4 Function: content-export

```typescript
// supabase/functions/content-export/index.ts
import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument } from "https://esm.sh/pdf-lib@1.17.1";

serve(async (req) => {
  const { contentId, format } = await req.json();

  // Generate export file
  let fileData: Uint8Array;
  if (format === "pdf") {
    fileData = await generatePdf(contentId);
  } else if (format === "png") {
    fileData = await generatePng(contentId);
  }

  // Upload to storage
  const supabase = createClient(...);
  const { data } = await supabase.storage
    .from("exports")
    .upload(`${contentId}/export.${format}`, fileData);

  return new Response(JSON.stringify({ url: data?.path }));
});
```

## 5. Core Features Implementation

### 5.1 User Authentication & Accounts

- Supabase Auth for login/signup
- User profiles stored in `users` table with RLS
- Auto-create user profile on signup via database trigger
- Subscription tier management linked to Stripe

### 5.2 Trending Feed

- Display trending topics from `trending_topics` table sorted by score
- Real-time updates via Supabase Realtime channel `trending_feed`
- Image gallery view with infinite scroll
- Categorization and filtering

### 5.3 Content Studio

- Rich text editor (TipTap/Quill)
- AI content generation via `ai-content-generate` Edge Function
- Media uploads to `content-media` storage bucket
- Draft & publish workflow with status management
- Content tagging system
- Version history (optional)

### 5.4 Checkout & Export

- Stripe checkout integration via `stripe-webhook`
- Content export via `content-export` Edge Function
- Export formats: PDF, PNG, DOCX, Markdown
- Subscription management portal
- Usage tracking and limits per tier

## 6. API Design (PostgREST)

### 6.1 Authentication

- All authenticated requests require JWT token in `Authorization: Bearer <token>` header

### 6.2 Endpoints

#### Users

- `GET /rest/v1/users?id=eq.<uuid>` - Get user profile
- `PATCH /rest/v1/users?id=eq.<uuid>` - Update user profile

#### Content

- `GET /rest/v1_content?user_id=eq.<uuid>&order=created_at.desc` - List user content
- `POST /rest/v1/content` - Create new content
- `PATCH /rest/v1/content?id=eq.<uuid>` - Update content
- `DELETE /rest/v1/content?id=eq.<uuid>` - Delete content

#### Trending Topics

- `GET /rest/v1/trending_topics?order=score.desc&limit=50` - Get trending topics

#### Subscriptions

- `GET /rest/v1/subscriptions?user_id=eq.<uuid>` - Get user subscription

## 7. Deployment Architecture

- **Frontend**: Vercel (Next.js optimized hosting with Edge Functions)
- **Backend**: Supabase (managed PostgreSQL, Auth, Storage, Edge Functions)
- **CDN**: Vercel Edge Network + Supabase CDN
- **External Integrations**: Stripe (payments), OpenAI/Anthropic (AI), Twitter/X/Reddit (trending data)
- **Monitoring**: Supabase Dashboard, Vercel Analytics
