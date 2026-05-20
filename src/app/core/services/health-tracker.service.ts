import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import {
  DailyHealthData, PetMood, PetState, SelfCareData
} from '../models/health-tracker.model';

const STORAGE_KEY = 'health_tracker_data';
const PET_KEY = 'health_pet_state';

@Injectable({ providedIn: 'root' })
export class HealthTrackerService {
  private healthData$ = new BehaviorSubject<DailyHealthData>(this.getTodayData());
  private petState$ = new BehaviorSubject<PetState>(this.getSavedPet());

  health$ = this.healthData$.asObservable();
  pet$ = this.petState$.asObservable();

  private getTodayData(): DailyHealthData {
    const today = new Date().toISOString().split('T')[0];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: DailyHealthData = JSON.parse(stored);
        if (parsed.date === today) return parsed;
      }
    } catch { /* ignore */ }
    return this.defaultData(today);
  }

  private defaultData(date: string): DailyHealthData {
    return {
      date,
      water: { glasses: 0, goalGlasses: 8 },
      fitness: { steps: 0, stepsGoal: 10000, workoutMinutes: 0, workoutGoalMinutes: 30, workoutType: '' },
      calories: { meals: [], calorieGoal: 2000 },
      sleep: { hours: 0, goalHours: 8, quality: 'fair' },
      selfCare: { meditation: false, skincare: false, journaling: false, reading: false, gratitude: false, stretch: false },
      activities: [
        { id: 'morning-walk', label: 'Morning Walk', icon: '🌅', completed: false, category: 'fitness' },
        { id: 'yoga', label: 'Yoga', icon: '🧘', completed: false, category: 'fitness' },
        { id: 'cycling', label: 'Cycling', icon: '🚴', completed: false, category: 'fitness' },
        { id: 'vitamins', label: 'Take Vitamins', icon: '💊', completed: false, category: 'health' },
        { id: 'healthy-breakfast', label: 'Healthy Breakfast', icon: '🥗', completed: false, category: 'nutrition' },
        { id: 'no-junk', label: 'No Junk Food', icon: '🚫', completed: false, category: 'nutrition' },
        { id: 'sun-exposure', label: 'Sun Exposure', icon: '☀️', completed: false, category: 'wellness' },
        { id: 'screen-break', label: 'Screen Break', icon: '👁️', completed: false, category: 'wellness' },
      ]
    };
  }

  private getSavedPet(): PetState {
    try {
      const stored = localStorage.getItem(PET_KEY);
      if (stored) return { ...this.defaultPet(), ...JSON.parse(stored) };
    } catch { /* ignore */ }
    return this.defaultPet();
  }

  private defaultPet(): PetState {
    return { name: 'Buddy', mood: 'neutral', healthScore: 0, streak: 0, level: 1, message: 'Log your first activity today! 🌱' };
  }

  private persist(data: DailyHealthData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    this.healthData$.next(data);
    this.syncPet(data);
  }

  private syncPet(data: DailyHealthData) {
    const score = this.calcScore(data);
    const mood = this.scoreToMood(score);
    const existing = this.petState$.value;
    const level = Math.max(1, Math.floor(score / 20) + 1);
    const updated: PetState = { ...existing, mood, healthScore: score, level, message: this.pickMessage(mood) };
    localStorage.setItem(PET_KEY, JSON.stringify(updated));
    this.petState$.next(updated);
  }

  private calcScore(data: DailyHealthData): number {
    const waterPct = Math.min(1, data.water.glasses / data.water.goalGlasses);
    const waterScore = waterPct * 25;

    const stepsPct = Math.min(1, data.fitness.steps / data.fitness.stepsGoal);
    const workoutPct = Math.min(1, data.fitness.workoutMinutes / data.fitness.workoutGoalMinutes);
    const fitnessScore = (stepsPct * 12.5) + (workoutPct * 12.5);

    const total = data.calories.meals.reduce((s, m) => s + m.calories, 0);
    const ratio = total > 0 ? total / data.calories.calorieGoal : 0;
    const calorieScore = total === 0 ? 0 : ratio >= 0.8 && ratio <= 1.2 ? 20 : ratio >= 0.6 && ratio <= 1.5 ? 12 : 5;

    const selfCount = Object.values(data.selfCare).filter(Boolean).length;
    const selfScore = (selfCount / 6) * 15;

    const sleepScore = Math.min(10, (data.sleep.hours / data.sleep.goalHours) * 10);

    const actCount = data.activities.filter(a => a.completed).length;
    const actScore = Math.min(5, (actCount / data.activities.length) * 10);

    return Math.min(100, Math.round(waterScore + fitnessScore + calorieScore + selfScore + sleepScore + actScore));
  }

  private scoreToMood(score: number): PetMood {
    if (score >= 90) return 'ecstatic';
    if (score >= 75) return 'happy';
    if (score >= 55) return 'good';
    if (score >= 35) return 'neutral';
    if (score >= 15) return 'sad';
    return 'sick';
  }

  private pickMessage(mood: PetMood): string {
    const msgs: Record<PetMood, string[]> = {
      ecstatic: ['You\'re absolutely crushing it! 🌟', 'Perfect health day! I\'m so proud! 🏆', 'You\'re my hero today! 💫'],
      happy: ['Great job! Keep the momentum! 💪', 'You\'re doing amazing today! 😄', 'Almost perfect — so happy for you!'],
      good: ['Good progress! Keep going! 🎯', 'You\'re on the right track! 👍', 'Doing well, push a little more!'],
      neutral: ['Let\'s do more together! 🌱', 'I believe in you — try one more thing.', 'You can do better, I know it! 💛'],
      sad: ['Please drink more water... 💧', 'I miss when you exercised... 😢', 'Let\'s get back on track together.'],
      sick: ['Please take care of yourself 🤒', 'I need you to log some activities...', 'I\'m not feeling well... help me! 😷']
    };
    const arr = msgs[mood];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // --- Public API ---

  addWaterGlass() {
    const data = { ...this.healthData$.value, water: { ...this.healthData$.value.water } };
    data.water.glasses += 1;
    this.persist(data);
  }

  removeWaterGlass() {
    const data = { ...this.healthData$.value, water: { ...this.healthData$.value.water } };
    if (data.water.glasses > 0) { data.water.glasses -= 1; this.persist(data); }
  }

  updateSteps(steps: number) {
    const data = { ...this.healthData$.value, fitness: { ...this.healthData$.value.fitness, steps } };
    this.persist(data);
  }

  addWorkout(minutes: number, type: string) {
    const f = this.healthData$.value.fitness;
    const data = { ...this.healthData$.value, fitness: { ...f, workoutMinutes: f.workoutMinutes + minutes, workoutType: type } };
    this.persist(data);
  }

  addMeal(name: string, calories: number, mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack') {
    const meal = { id: Date.now().toString(), name, calories, mealType, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    const data = { ...this.healthData$.value, calories: { ...this.healthData$.value.calories, meals: [...this.healthData$.value.calories.meals, meal] } };
    this.persist(data);
  }

  removeMeal(id: string) {
    const data = { ...this.healthData$.value, calories: { ...this.healthData$.value.calories, meals: this.healthData$.value.calories.meals.filter(m => m.id !== id) } };
    this.persist(data);
  }

  updateSleep(hours: number, quality: 'poor' | 'fair' | 'good' | 'excellent') {
    const data = { ...this.healthData$.value, sleep: { ...this.healthData$.value.sleep, hours, quality } };
    this.persist(data);
  }

  toggleSelfCare(key: keyof SelfCareData) {
    const sc = { ...this.healthData$.value.selfCare, [key]: !this.healthData$.value.selfCare[key] };
    this.persist({ ...this.healthData$.value, selfCare: sc });
  }

  toggleActivity(id: string) {
    const acts = this.healthData$.value.activities.map(a => a.id === id ? { ...a, completed: !a.completed } : a);
    this.persist({ ...this.healthData$.value, activities: acts });
  }

  renamePet(name: string) {
    const pet = { ...this.petState$.value, name };
    localStorage.setItem(PET_KEY, JSON.stringify(pet));
    this.petState$.next(pet);
  }
}
