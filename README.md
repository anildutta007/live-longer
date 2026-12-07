# Live Longer — AI Longevity, Nutrition & Mobility Companion

A personalized web application designed to help users live healthier, stay disease-free, and preserve lifelong joint & physical mobility based on their **age**, **diet preferences**, and **medical markers**.

## Key Features
- **Zero Friction for Visitors**: All users automatically use the app's secure server-side Gemini API (`/api/generate-plan` & `/api/ask-coach`) — visitors never need to supply or manage an API key, and your API key is never exposed in browser code.
- **Age-Specific Longevity Blueprint**: Adapts daily routines, exercise intensity, balance/fall-prevention, and preventive health screenings to the user's age decade.
- **Granular Dietary Personalization**:
  - **Vegetarian** vs **Non-Vegetarian**
  - Exact **kinds of meat/seafood** allowed (Fish & Seafood, Chicken, Turkey, Mutton/Lamb, Beef, Pork)
  - Explicit **Egg Preference** (*Whole Eggs*, *Egg Whites Only*, or *No Eggs*)
- **Medical Condition Targeting**:
  - High Cholesterol
  - Lack of Vitamin D
  - Lack of Vitamin B12
  - Pre-Diabetic / Diabetic
  - High Blood Pressure & Joint Stiffness
- **Embedded YouTube Exercise Demonstration Videos**: Every suggested exercise includes an embedded physical-therapy YouTube video player, plus a 24-video mobility library.

## Deployment Configuration (Vercel)
1. In your **Vercel Project Dashboard** (`Settings` -> `Environment Variables`), add:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: *Your Google Gemini API key*
2. Redeploy (or push to `main`) — every user visiting the app will automatically use your server-side Gemini API securely!

## Local Development
1. Create a `.env.local` file in the root folder:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
2. Install & start:
   ```bash
   npm install
   npm run dev
   ```
