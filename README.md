# CityWallet MVP

AI-powered local offer platform built with Next.js 14 + Supabase + Groq.

## Setup

1. Copy `.env.example` to `.env.local` and fill keys.
2. Apply SQL in `supabase/migrations/20260425_init_citywallet.sql` to your Supabase project.
3. Install deps: `npm install`
4. Run: `npm run dev`
5. Seed merchants: `POST /api/seed`

## Routes

- `/register` / `/login`
- `/dashboard`
- `/redeem/[offer_id]`
- `/history`
- `/merchant/register` / `/merchant/login`
- `/merchant/dashboard`

## API

- `POST /api/generate-offer`
- `POST /api/redeem`
- `POST /api/seed`
- `GET /api/weather?city=Stuttgart`
