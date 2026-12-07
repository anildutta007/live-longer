# Live Longer — AI Longevity, Nutrition & Mobility Companion

A personalized web application designed to help you live healthier, stay disease-free, and preserve lifelong joint & physical mobility based on your **age**, **diet preferences**, and **medical markers**.

## Key Features
- **Age-Specific Longevity Blueprint**: Adapts daily routines, exercise intensity, balance/fall-prevention, and preventive health screenings to your age decade.
- **Granular Dietary Personalization**:
  - **Vegetarian** vs **Non-Vegetarian**
  - Select exact **kinds of meat/seafood** you eat (Fish & Seafood, Chicken, Turkey, Mutton/Lamb, Beef, Pork)
  - Explicit **Egg Preference** (*Whole Eggs*, *Egg Whites Only*, or *No Eggs*)
- **Medical Condition Targeting**:
  - High Cholesterol
  - Lack of Vitamin D
  - Lack of Vitamin B12
  - Pre-Diabetic / Diabetic
  - High Blood Pressure & Joint Stiffness
- **Embedded YouTube Exercise Demonstration Videos**: Every suggested exercise links to a verified, embeddable physical-therapy demonstration video right inside the app, plus a 24-video mobility library.
- **Gemini AI-Powered Plan & Interactive Coach**: Powered by `@google/genai` (`gemini-2.5-flash`) with structured output and an interactive Q&A Longevity Coach.
- **100% Private Local Browser Storage**: Your profile, daily checklists, hydration tracker, streaks, and API key stay privately in your browser's `localStorage`.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open the local URL shown in the terminal (e.g. `http://localhost:5173`), click **API Key** (or **Add Gemini API Key**) to paste your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey), and generate your personalized plan!
   *(Alternatively, set `VITE_GEMINI_API_KEY=your_key_here` in a `.env.local` file.)*
