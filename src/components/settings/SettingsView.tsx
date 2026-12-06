'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Download,
  LogOut,
  Save,
  Settings,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  ACTIVITY_LABELS,
  calculateNutritionTargets,
  GOAL_LABELS,
} from '@/lib/nutrition';
import { toDisplayWeightValue, toKgFromUnit } from '@/lib/utils';
import { Badge, Button, Input, Select } from '@/components/ui/primitives';
import { BuyMeACoffeeSection } from '@/components/ui/BuyMeACoffeeSection';
import { HeroPersonalizerSection } from '@/components/settings/HeroPersonalizerSection';
import type {
  ActivityLevel,
  DietaryPreference,
  PrimaryGoal,
  WeightUnit,
} from '@/types/cuttrack';

export function SettingsView() {
  const { state, updateProfile, exportHistoryCSV, signOut } = useApp();
  const profile = state.profile!;
  const targets = state.targets!;

  const [fullName, setFullName] = useState(profile.fullName);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [unit, setUnit] = useState<WeightUnit>(profile.preferredWeightUnit);
  const [currentWeightInput, setCurrentWeightInput] = useState(() =>
    toDisplayWeightValue(profile.currentWeightKg, profile.preferredWeightUnit)
  );
  const [targetWeightInput, setTargetWeightInput] = useState(() =>
    toDisplayWeightValue(profile.targetWeightKg, profile.preferredWeightUnit)
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>(profile.primaryGoal);
  const [weeklyRate, setWeeklyRate] = useState(profile.weeklyWeightChangeKg);
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    profile.dietaryPreference
  );
  const [allergies, setAllergies] = useState(profile.allergies);
  const [gymDaysPerWeek, setGymDaysPerWeek] = useState(profile.gymDaysPerWeek);

  const [customCalories, setCustomCalories] = useState(targets.dailyCalorieTarget);
  const [customProtein, setCustomProtein] = useState(targets.proteinGrams);
  const [customCarbs, setCustomCarbs] = useState(targets.carbsGrams);
  const [customFat, setCustomFat] = useState(targets.fatGrams);
  const [customWater, setCustomWater] = useState(targets.waterMl);
  const [savedBanner, setSavedBanner] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'hero'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#hero-personalizer'
      ? 'hero'
      : 'profile'
  );

  const handleRecalculateScientific = () => {
    const currentWeightKg = toKgFromUnit(currentWeightInput, unit);
    const targetWeightKg = toKgFromUnit(targetWeightInput, unit);
    const next = calculateNutritionTargets({
      age,
      gender: profile.gender,
      heightCm,
      currentWeightKg,
      targetWeightKg,
      activityLevel,
      primaryGoal,
      weeklyWeightChangeKg: weeklyRate,
      gymDaysPerWeek,
    });
    setCustomCalories(next.dailyCalorieTarget);
    setCustomProtein(next.proteinGrams);
    setCustomCarbs(next.carbsGrams);
    setCustomFat(next.fatGrams);
    setCustomWater(next.waterMl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentWeightKg = toKgFromUnit(currentWeightInput, unit);
    const targetWeightKg = toKgFromUnit(targetWeightInput, unit);

    await updateProfile(
      {
        fullName: fullName.trim() || profile.fullName,
        age,
        heightCm,
        preferredWeightUnit: unit,
        currentWeightKg,
        targetWeightKg,
        activityLevel,
        primaryGoal,
        weeklyWeightChangeKg: weeklyRate,
        dietaryPreference,
        allergies: allergies.trim() || 'None',
        gymDaysPerWeek,
      },
      {
        dailyCalorieTarget: Math.max(1200, customCalories),
        proteinGrams: customProtein,
        carbsGrams: customCarbs,
        fatGrams: customFat,
        waterMl: customWater,
      }
    );
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-8 w-full">
      <section className="flex flex-wrap items-end justify-between gap-6 border-b border-[#282828] pb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#949494]">
            Athlete Profile
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-[0.95] text-[#F5F5F5] mt-2">
            YOUR <span className="text-[#93FC04]">SETTINGS.</span>
          </h1>
          <p className="text-sm text-[#949494] mt-2">
            Manage your profile, daily targets, and homepage hero banner.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={exportHistoryCSV}>
            <Download className="h-4 w-4 text-[#93FC04]" />
            Export CSV
          </Button>
          <Button variant="danger" size="sm" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </section>

      {/* Clean Section Tabs */}
      <div className="flex items-center gap-6 border-b border-[#282828]">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-3 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'border-[#93FC04] text-[#F5F5F5]'
              : 'border-transparent text-[#949494] hover:text-[#F5F5F5]'
          }`}
        >
          <Settings className="h-3.5 w-3.5 text-[#93FC04]" />
          Profile &amp; Targets
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`pb-3 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'hero'
              ? 'border-[#93FC04] text-[#F5F5F5]'
              : 'border-transparent text-[#949494] hover:text-[#F5F5F5]'
          }`}
        >
          <Camera className="h-3.5 w-3.5 text-[#93FC04]" />
          Hero Banner
        </button>
      </div>

      {targets.safetyWarnings.length > 0 && (
        <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
          {targets.safetyWarnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-300">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'hero' ? (
        <HeroPersonalizerSection />
      ) : (
        <form onSubmit={handleSave} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Body & Training Preferences */}
            <section className="lg:col-span-7 bg-[#141414] border border-[#282828] rounded-sm p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242424] pb-4">
                <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                  Body &amp; Goal Profile
                </h2>
                <Badge variant="muted">
                  BMI {targets.bmi} · BMR {targets.bmr} · TDEE {targets.tdee}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Full Name
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Age
              </label>
              <Input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 25)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Height (cm)
              </label>
              <Input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value) || 175)}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Preferred Unit
              </label>
              <Select
                value={unit}
                onChange={(e) => {
                  const nextUnit = e.target.value as WeightUnit;
                  if (nextUnit !== unit) {
                    const curKg = toKgFromUnit(currentWeightInput, unit);
                    const tgtKg = toKgFromUnit(targetWeightInput, unit);
                    setUnit(nextUnit);
                    setCurrentWeightInput(toDisplayWeightValue(curKg, nextUnit));
                    setTargetWeightInput(toDisplayWeightValue(tgtKg, nextUnit));
                  }
                }}
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="lbs">Pounds (lbs)</option>
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Current Weight ({unit})
              </label>
              <Input
                type="number"
                step="0.1"
                value={currentWeightInput}
                onChange={(e) =>
                  setCurrentWeightInput(Number(e.target.value) || 0)
                }
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Target Weight ({unit})
              </label>
              <Input
                type="number"
                step="0.1"
                value={targetWeightInput}
                onChange={(e) =>
                  setTargetWeightInput(Number(e.target.value) || 0)
                }
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Primary Goal
              </label>
              <Select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value as PrimaryGoal)}
              >
                {Object.entries(GOAL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Activity Level
              </label>
              <Select
                value={activityLevel}
                onChange={(e) =>
                  setActivityLevel(e.target.value as ActivityLevel)
                }
              >
                {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Weekly Rate (kg/wk)
              </label>
              <Input
                type="number"
                step="0.05"
                value={weeklyRate}
                onChange={(e) => setWeeklyRate(Number(e.target.value) || 0.5)}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Dietary Preference
              </label>
              <Select
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as DietaryPreference)
                }
              >
                <option value="non_vegetarian">Non-Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Gym Days / Week
              </label>
              <Input
                type="number"
                min={0}
                max={7}
                value={gymDaysPerWeek}
                onChange={(e) => setGymDaysPerWeek(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                Allergies / Notes
              </label>
              <Input
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
              />
            </div>
              </div>
            </section>

            {/* Right Column: Daily Nutrition Targets */}
            <section className="lg:col-span-5 bg-[#141414] border border-[#282828] rounded-sm p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                      Daily Targets
                    </h2>
                    <p className="text-xs text-[#949494] mt-0.5">
                      Customize or recalculate from profile.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleRecalculateScientific}
                  >
                    Recalculate
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Daily Calories (kcal)
                    </label>
                    <Input
                      type="number"
                      min={1200}
                      value={customCalories}
                      onChange={(e) =>
                        setCustomCalories(Number(e.target.value) || 1500)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Protein (g)
                    </label>
                    <Input
                      type="number"
                      value={customProtein}
                      onChange={(e) =>
                        setCustomProtein(Number(e.target.value) || 100)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Carbs (g)
                    </label>
                    <Input
                      type="number"
                      value={customCarbs}
                      onChange={(e) =>
                        setCustomCarbs(Number(e.target.value) || 150)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Fat (g)
                    </label>
                    <Input
                      type="number"
                      value={customFat}
                      onChange={(e) =>
                        setCustomFat(Number(e.target.value) || 50)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Water (ml)
                    </label>
                    <Input
                      type="number"
                      step={100}
                      value={customWater}
                      onChange={(e) =>
                        setCustomWater(Number(e.target.value) || 2500)
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#242424]">
                {savedBanner ? (
                  <span className="text-xs text-[#93FC04] font-bold flex items-center gap-1.5">
                    <Check className="h-4 w-4" /> Changes saved
                  </span>
                ) : (
                  <span className="text-xs text-[#777777]">
                    Syncs to your account
                  </span>
                )}
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Save Settings
                </Button>
              </div>
            </section>
          </div>
        </form>
      )}

      <BuyMeACoffeeSection />
    </div>
  );
}
