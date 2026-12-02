# CUTTRACK — Personal Indian Nutrition, Fitness & Weight Management Platform

CUTTRACK is a fast, clean, Apple Health–inspired personal fitness and nutrition tracker built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, Recharts, and Firebase Auth & Cloud Firestore.

---

## Core Highlights

- **Zero Paid AI Dependencies**: Standard food search, meal logging, and macro/micronutrient calculations run **100% locally and instantaneously** using a structured Indian & everyday food database ([indian-foods.json](src/data/indian-foods.json)) — no AI API key required.
- **Comprehensive Indian Food Database**: 85+ verified Indian & staple foods across Indian Staples (`Roti / Chapati`, `Paratha`, `Rice`, `Poha`, `Upma`, `Khichdi`), Dal & Legumes (`Arhar`, `Moong`, `Masoor`, `Chana`, `Urad`, `Rajma`, `Chole`, `Sprouts`), Vegetables & Sabji (`Palak Paneer`, `Matar Paneer`, `Bhindi`, `Aloo Gobi`, `Soya Chunk Sabji`), Non-Veg, Eggs, Dairy, Cereals, Fruits, Snacks, Beverages, Desserts, and optional alcoholic beverages.
- **Smart Search Dropdown & Instant Scaling**: Instant filtering with English & Hindi/Indian aliases, keyboard navigation, quantity stepper (`[ - ] 2 [ + ]`), unit switching (`piece`, `g`, `bowl`, `cup`, `tbsp`, `ml`), and live proportional calculation of calories, macros, and micronutrients (displaying `Data unavailable` for unverified micronutrients rather than `0`).
- **Custom Food Entry**: Create, edit, and delete personal custom foods persisted to Cloud Firestore (`customFoods`) and `localStorage`, appearing immediately in the search dropdown.
- **Meal Tracking**: Organized into Breakfast, Lunch, Evening Snacks, Dinner, Pre-workout, and Post-workout with Save as Favourite Meal, Repeat Yesterday's Meal, Copy Previous Meal, and Recently Added Foods.
- **Day-Wise Gym, Running, Weight & Calendar**: Simple muscle + duration gym tracker, running pace tracker, 7-day rolling weight trend, and interactive monthly/weekly calendar.

---

## Local Setup

1. **Install dependencies**

```bash
npm install
```

2. **Configure environment variables (Optional)**

Copy `.env.example` to `.env.local` if you want Firebase Auth + Cloud Firestore sync:

```bash
cp .env.example .env.local
```

Without Firebase keys, CUTTRACK works immediately in **Local-First Mode** (`localStorage`) and includes a **Demo Account**.

3. **Run the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Firebase Security Rules & Vercel Deployment

Deploy `firestore.rules` to scope all collections (`users`, `dailyLogs`, `meals`, `customFoods`, `savedFoods`, `workouts`, `runningSessions`, `weightEntries`, `customExercises`, `achievements`) strictly to the authenticated user:

```bash
firebase deploy --only firestore:rules
```
