import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HealthTrackerService } from 'src/app/core/services/health-tracker.service';
import { DailyHealthData, PetMood, PetState, SelfCareData } from 'src/app/core/models/health-tracker.model';

@Component({
  selector: 'app-health-pet',
  templateUrl: './health-pet.component.html',
  styleUrls: ['./health-pet.component.scss']
})
export class HealthPetComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  health!: DailyHealthData;
  pet!: PetState;

  // Fitness inputs
  stepsInput = 0;
  workoutMinutesInput = 0;
  selectedWorkoutType = '';

  // Calories inputs
  mealNameInput = '';
  mealCaloriesInput: number | null = null;
  selectedMealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' = 'breakfast';

  // Sleep inputs
  sleepHoursInput = 0;
  selectedSleepQuality: 'poor' | 'fair' | 'good' | 'excellent' = 'fair';

  // Pet rename
  editingName = false;
  petNameInput = '';

  readonly workoutTypes = [
    { label: 'Walk', value: 'Walk', icon: '🚶' },
    { label: 'Run', value: 'Run', icon: '🏃' },
    { label: 'Yoga', value: 'Yoga', icon: '🧘' },
    { label: 'Gym', value: 'Gym', icon: '🏋️' },
    { label: 'Swim', value: 'Swim', icon: '🏊' },
    { label: 'Cycle', value: 'Cycle', icon: '🚴' },
  ];

  readonly mealTypes = [
    { label: 'Breakfast', value: 'breakfast' as const, icon: '🌅' },
    { label: 'Lunch', value: 'lunch' as const, icon: '🌞' },
    { label: 'Dinner', value: 'dinner' as const, icon: '🌙' },
    { label: 'Snack', value: 'snack' as const, icon: '🍎' },
  ];

  readonly sleepQualities = [
    { label: 'Poor', value: 'poor' as const, icon: '😴' },
    { label: 'Fair', value: 'fair' as const, icon: '😐' },
    { label: 'Good', value: 'good' as const, icon: '🙂' },
    { label: 'Excellent', value: 'excellent' as const, icon: '😊' },
  ];

  readonly selfCareItems: { key: keyof SelfCareData; label: string; icon: string }[] = [
    { key: 'meditation', label: 'Meditation', icon: '🧘' },
    { key: 'skincare', label: 'Skincare', icon: '🧴' },
    { key: 'journaling', label: 'Journaling', icon: '📓' },
    { key: 'reading', label: 'Reading', icon: '📚' },
    { key: 'gratitude', label: 'Gratitude', icon: '🙏' },
    { key: 'stretch', label: 'Stretching', icon: '🤸' },
  ];

  constructor(private tracker: HealthTrackerService) {}

  ngOnInit() {
    this.tracker.health$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      this.health = data;
      this.stepsInput = data.fitness.steps;
      this.sleepHoursInput = data.sleep.hours;
      this.selectedSleepQuality = data.sleep.quality;
    });
    this.tracker.pet$.pipe(takeUntil(this.destroy$)).subscribe(pet => {
      this.pet = pet;
      this.petNameInput = pet.name;
    });
  }

  // --- Water ---
  addWater() { this.tracker.addWaterGlass(); }
  removeWater() { this.tracker.removeWaterGlass(); }

  getWaterArray() { return Array(this.health?.water?.goalGlasses || 8).fill(0); }
  getWaterPercent() { return Math.min(100, ((this.health?.water?.glasses || 0) / (this.health?.water?.goalGlasses || 8)) * 100); }

  onWaterGlassClick(index: number) {
    const current = this.health?.water?.glasses || 0;
    if (index < current) { this.tracker.removeWaterGlass(); } else { this.tracker.addWaterGlass(); }
  }

  // --- Fitness ---
  onStepsChange() { this.tracker.updateSteps(this.stepsInput || 0); }
  selectWorkoutType(type: string) { this.selectedWorkoutType = type; }

  addWorkout() {
    if (this.workoutMinutesInput > 0 && this.selectedWorkoutType) {
      this.tracker.addWorkout(this.workoutMinutesInput, this.selectedWorkoutType);
      this.workoutMinutesInput = 0;
    }
  }

  getStepsPercent() { return Math.min(100, ((this.health?.fitness?.steps || 0) / (this.health?.fitness?.stepsGoal || 10000)) * 100); }

  // --- Calories ---
  getTotalCalories() { return this.health?.calories?.meals?.reduce((s, m) => s + m.calories, 0) || 0; }
  getCaloriePercent() { return Math.min(100, (this.getTotalCalories() / (this.health?.calories?.calorieGoal || 2000)) * 100); }
  getCalorieColor(): 'primary' | 'accent' | 'warn' {
    const pct = this.getCaloriePercent();
    return pct > 120 ? 'warn' : pct > 80 ? 'accent' : 'primary';
  }

  getMealIcon(type: string) {
    return this.mealTypes.find(m => m.value === type)?.icon || '🍽️';
  }

  addMeal() {
    if (this.mealNameInput.trim() && this.mealCaloriesInput && this.mealCaloriesInput > 0) {
      this.tracker.addMeal(this.mealNameInput.trim(), this.mealCaloriesInput, this.selectedMealType);
      this.mealNameInput = '';
      this.mealCaloriesInput = null;
    }
  }

  removeMeal(id: string) { this.tracker.removeMeal(id); }

  // --- Sleep ---
  onSleepChange() { this.tracker.updateSleep(this.sleepHoursInput, this.selectedSleepQuality); }
  selectSleepQuality(q: 'poor' | 'fair' | 'good' | 'excellent') {
    this.selectedSleepQuality = q;
    this.tracker.updateSleep(this.sleepHoursInput, q);
  }

  // --- Self-care ---
  toggleSelfCare(key: keyof SelfCareData) { this.tracker.toggleSelfCare(key); }
  getSelfCareCount() { return this.health?.selfCare ? Object.values(this.health.selfCare).filter(Boolean).length : 0; }

  // --- Activities ---
  toggleActivity(id: string) { this.tracker.toggleActivity(id); }
  getActivitiesCount() { return this.health?.activities?.filter(a => a.completed).length || 0; }

  // --- Pet ---
  getMoodEmoji(): string {
    const map: Record<PetMood, string> = { ecstatic: '🌟', happy: '😄', good: '🙂', neutral: '😐', sad: '😢', sick: '🤒' };
    return map[this.pet?.mood] || '😐';
  }

  getScoreColor(): string {
    const score = this.pet?.healthScore || 0;
    if (score >= 75) return '#4caf50';
    if (score >= 50) return '#ff9800';
    if (score >= 25) return '#f44336';
    return '#9e9e9e';
  }

  getCircumference(): string { return `${2 * Math.PI * 50}`; }
  getOffset(): string {
    const circ = 2 * Math.PI * 50;
    const score = this.pet?.healthScore || 0;
    return `${circ - (circ * score) / 100}`;
  }

  startRenamePet() { this.editingName = true; this.petNameInput = this.pet.name; }
  savePetName() { if (this.petNameInput.trim()) this.tracker.renamePet(this.petNameInput.trim()); this.editingName = false; }

  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
}
