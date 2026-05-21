// ==========================================
// APP STATE & CONSTANTS
// ==========================================

// Global state variables
let state = {
  profile: null, // { gender, age, weight, height, activityLevel, activityFactor, goal, bmr, tdee, targetCalories, macros: { p, c, f } }
  workoutRoutines: {}, // { [dayId]: [{ id, name, category, sets, reps, weight }] }
  weightHistory: [], // [{ id, date, weight }]
  activeMainTab: 'dashboard',
  activeWorkoutDay: '', // Current selected workout day ID
  selectedGender: '',
  selectedActivityLevel: '',
  selectedActivityFactor: 1.2,
  selectedGoal: ''
};

// Standard preset exercises categorized
const PRESET_EXERCISES = {
  "Brust (Chest)": [
    "Bankdrücken (Langhantel)",
    "Schrägbankdrücken (Kurzhantel)",
    "Flys / Fliegende (Kurzhantel)",
    "Liegestütze",
    "Dips (Brust-Fokus)"
  ],
  "Rücken (Back)": [
    "Kreuzheben (Deadlift)",
    "Klimmzüge",
    "Langhantelrudern",
    "Latzug am Kabelzug",
    "Kabelrudern eng"
  ],
  "Beine (Legs)": [
    "Kniebeugen (Squat)",
    "Beinpresse",
    "Rumänisches Kreuzheben",
    "Beinstrecker",
    "Beinbeuger (liegend/sitzend)",
    "Wadenheben"
  ],
  "Schultern (Shoulders)": [
    "Schulterdrücken (Overhead Press)",
    "Seitheben (Kurzhantel)",
    "Vorgebeugtes Seitheben",
    "Frontheben"
  ],
  "Arme (Arms)": [
    "Bizeps-Curls (Kurzhantel)",
    "Hammer-Curls",
    "Langhantel-Curl (SZ-Stange)",
    "Trizeps-Drücken am Kabelzug",
    "Stirndrücken (Skull Crusher)"
  ],
  "Core / Bauch": [
    "Plank (Unterarmstütz)",
    "Crunches",
    "Beinheben (hängend)",
    "Russian Twists"
  ],
  "Anderes": [
    "Eigene Übung..."
  ]
};

// Chart instances for destruction before re-rendering
let macroChartInstance = null;
let weightChartInstance = null;

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  // Load data from Local Storage
  loadFromLocalStorage();

  // If no routines exist, seed some standard training days (Push, Pull, Legs)
  if (Object.keys(state.workoutRoutines).length === 0) {
    seedDefaultRoutines();
  }

  // Set the first day active
  if (!state.activeWorkoutDay && Object.keys(state.workoutRoutines).length > 0) {
    state.activeWorkoutDay = Object.keys(state.workoutRoutines)[0];
  }

  // Populate dropdowns & presets
  populateExercisePresets();
  
  // Set default date to today in the Progress log input
  const dateInput = document.getElementById('log-date');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  // Setup UI state according to loaded data
  if (state.profile) {
    applyProfileToForm();
  }

  // Run render functions
  updateUI();
  
  // Init Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Seed default split days to make it look premium out of the box
function seedDefaultRoutines() {
  state.workoutRoutines = {
    'day-1': [
      { id: 'ex-1', name: 'Bankdrücken (Langhantel)', category: 'Brust (Chest)', sets: 4, reps: 8, weight: 60 },
      { id: 'ex-2', name: 'Schulterdrücken (Overhead Press)', category: 'Schultern (Shoulders)', sets: 3, reps: 10, weight: 35 },
      { id: 'ex-3', name: 'Trizeps-Drücken am Kabelzug', category: 'Arme (Arms)', sets: 3, reps: 12, weight: 20 }
    ],
    'day-2': [
      { id: 'ex-4', name: 'Klimmzüge', category: 'Rücken (Back)', sets: 4, reps: 6, weight: 0 },
      { id: 'ex-5', name: 'Langhantelrudern', category: 'Rücken (Back)', sets: 3, reps: 10, weight: 45 },
      { id: 'ex-6', name: 'Bizeps-Curls (Kurzhantel)', category: 'Arme (Arms)', sets: 3, reps: 12, weight: 12.5 }
    ],
    'day-3': [
      { id: 'ex-7', name: 'Kniebeugen (Squat)', category: 'Beine (Legs)', sets: 4, reps: 8, weight: 80 },
      { id: 'ex-8', name: 'Rumänisches Kreuzheben', category: 'Beine (Legs)', sets: 3, reps: 10, weight: 70 },
      { id: 'ex-9', name: 'Crunches', category: 'Core / Bauch', sets: 3, reps: 15, weight: 0 }
    ]
  };
  
  // Custom display names for days stored in routine structure
  state.workoutRoutineNames = {
    'day-1': 'Tag 1: Push (Brust/Schulter/Trizeps)',
    'day-2': 'Tag 2: Pull (Rücken/Bizeps)',
    'day-3': 'Tag 3: Legs (Beine/Core)'
  };
  
  saveToLocalStorage();
}

// ==========================================
// LOCAL STORAGE PERSISTENCE
// ==========================================

function saveToLocalStorage() {
  localStorage.setItem('pulsefit_profile', JSON.stringify(state.profile));
  localStorage.setItem('pulsefit_routines', JSON.stringify(state.workoutRoutines));
  localStorage.setItem('pulsefit_routine_names', JSON.stringify(state.workoutRoutineNames));
  localStorage.setItem('pulsefit_weight_history', JSON.stringify(state.weightHistory));
}

function loadFromLocalStorage() {
  const profileData = localStorage.getItem('pulsefit_profile');
  const routinesData = localStorage.getItem('pulsefit_routines');
  const routineNamesData = localStorage.getItem('pulsefit_routine_names');
  const weightData = localStorage.getItem('pulsefit_weight_history');

  if (profileData) state.profile = JSON.parse(profileData);
  if (routinesData) state.workoutRoutines = JSON.parse(routinesData);
  if (routineNamesData) state.workoutRoutineNames = JSON.parse(routineNamesData);
  if (weightData) state.weightHistory = JSON.parse(weightData);
}

// ==========================================
// NAVIGATION HANDLERS
// ==========================================

window.switchMainTab = function(tabId) {
  state.activeMainTab = tabId;

  // Toggle main content sections
  document.querySelectorAll('.main-tab-content').forEach(section => {
    section.classList.add('hidden');
  });
  document.getElementById(`tab-${tabId}`).classList.remove('hidden');

  // Toggle Header Nav Buttons (Desktop)
  document.querySelectorAll('nav button').forEach(btn => {
    btn.classList.remove('active-tab-btn', 'text-brand-green');
    btn.classList.add('text-slate-400', 'hover:text-slate-200');
  });
  
  const activeBtn = document.getElementById(`nav-btn-${tabId}`);
  if (activeBtn) {
    activeBtn.classList.add('active-tab-btn');
    activeBtn.classList.remove('text-slate-400', 'hover:text-slate-200');
  }

  // Toggle Mobile Nav Buttons (Mobile)
  document.querySelectorAll('nav[class*="md:hidden"] button').forEach(btn => {
    btn.classList.remove('text-brand-green', 'text-brand-cyan');
    btn.classList.add('text-slate-400');
  });

  const activeMobileBtn = document.getElementById(`mobile-nav-btn-${tabId}`);
  if (activeMobileBtn) {
    // Add colored highlight based on tab
    if (tabId === 'progress') {
      activeMobileBtn.classList.add('text-brand-cyan');
    } else {
      activeMobileBtn.classList.add('text-brand-green');
    }
    activeMobileBtn.classList.remove('text-slate-400');
  }

  // Specific tab entry actions
  if (tabId === 'dashboard') {
    renderDashboard();
  } else if (tabId === 'workout') {
    renderWorkoutPlanner();
  } else if (tabId === 'progress') {
    renderProgressTracker();
  }

  // Recreate Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
};

window.scrollToCalculator = function() {
  document.getElementById('calculator-section').scrollIntoView({ behavior: 'smooth' });
};

// ==========================================
// CALCULATOR & PROFILE HANDLERS
// ==========================================

window.setGender = function(gender) {
  state.selectedGender = gender;
  
  const maleBtn = document.getElementById('gender-male');
  const femaleBtn = document.getElementById('gender-female');
  const hiddenInput = document.getElementById('input-gender');
  
  hiddenInput.value = gender;
  
  if (gender === 'male') {
    maleBtn.classList.add('selected-card-cyan');
    maleBtn.classList.remove('border-slate-800', 'bg-slate-900/40');
    femaleBtn.classList.remove('selected-card-cyan', 'selected-card-green', 'selected-card-yellow');
    femaleBtn.classList.add('border-slate-800', 'bg-slate-900/40');
  } else {
    femaleBtn.classList.add('selected-card-cyan');
    femaleBtn.classList.remove('border-slate-800', 'bg-slate-900/40');
    maleBtn.classList.remove('selected-card-cyan', 'selected-card-green', 'selected-card-yellow');
    maleBtn.classList.add('border-slate-800', 'bg-slate-900/40');
  }
};

window.setActivity = function(level, factor) {
  state.selectedActivityLevel = level;
  state.selectedActivityFactor = factor;
  
  const hiddenInput = document.getElementById('input-activityLevel');
  hiddenInput.value = level;
  
  const ids = ['sedentary', 'light', 'moderate', 'active'];
  ids.forEach(id => {
    const card = document.getElementById(`act-${id}`);
    if (id === level) {
      card.classList.add('selected-card-green');
      card.classList.remove('border-slate-800', 'bg-slate-900/40');
    } else {
      card.classList.remove('selected-card-green');
      card.classList.add('border-slate-800', 'bg-slate-900/40');
    }
  });
};

window.setGoal = function(goal) {
  state.selectedGoal = goal;
  
  const hiddenInput = document.getElementById('input-goal');
  hiddenInput.value = goal;
  
  const goals = ['build', 'cut', 'maintain'];
  goals.forEach(g => {
    const card = document.getElementById(`goal-${g}`);
    
    if (g === goal) {
      let highlightClass = 'selected-card-green';
      if (g === 'cut') highlightClass = 'selected-card-cyan';
      if (g === 'maintain') highlightClass = 'selected-card-yellow';
      
      card.classList.add(highlightClass);
      card.classList.remove('border-slate-800', 'bg-slate-900/40');
    } else {
      card.classList.remove('selected-card-green', 'selected-card-cyan', 'selected-card-yellow');
      card.classList.add('border-slate-800', 'bg-slate-900/40');
    }
  });
};

function applyProfileToForm() {
  const p = state.profile;
  setGender(p.gender);
  document.getElementById('input-age').value = p.age;
  document.getElementById('input-weight').value = p.weight;
  document.getElementById('input-height').value = p.height;
  setActivity(p.activityLevel, p.activityFactor);
  setGoal(p.goal);
}

window.calculateFitnessProfile = function(event) {
  event.preventDefault();
  
  const gender = state.selectedGender;
  const age = parseInt(document.getElementById('input-age').value);
  const weight = parseFloat(document.getElementById('input-weight').value);
  const height = parseInt(document.getElementById('input-height').value);
  const activityLevel = state.selectedActivityLevel;
  const activityFactor = state.selectedActivityFactor;
  const goal = state.selectedGoal;
  
  if (!gender || !activityLevel || !goal) {
    alert("Bitte fülle alle Formularabschnitte aus (Geschlecht, Aktivitätslevel und Ziel auswählen).");
    return;
  }
  
  // 1. Calculate BMR (Mifflin-St Jeor)
  let bmr = 0;
  if (gender === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }
  bmr = Math.round(bmr);
  
  // 2. Calculate TDEE
  let tdee = Math.round(bmr * activityFactor);
  
  // 3. Target Calories based on Goal
  let targetCalories = tdee;
  if (goal === 'build') {
    targetCalories = tdee + 400; // Surplus
  } else if (goal === 'cut') {
    targetCalories = Math.max(1200, tdee - 500); // Deficit with floor for health safety
  }
  targetCalories = Math.round(targetCalories);
  
  // 4. Macro Splits
  let proteinPerKg = 1.8;
  let fatPerKg = 1.0;
  
  if (goal === 'build') {
    proteinPerKg = 2.0;
    fatPerKg = 1.0;
  } else if (goal === 'cut') {
    proteinPerKg = 2.2;
    fatPerKg = 0.8;
  }
  
  let proteinG = Math.round(weight * proteinPerKg);
  let fatG = Math.round(weight * fatPerKg);
  
  // Calories from Protein & Fat
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  
  // Carbs are the remaining calories
  const remainingKcal = Math.max(0, targetCalories - (proteinKcal + fatKcal));
  let carbsG = Math.round(remainingKcal / 4);
  const carbsKcal = carbsG * 4;
  
  // Save profile to state
  state.profile = {
    gender,
    age,
    weight,
    height,
    activityLevel,
    activityFactor,
    goal,
    bmr,
    tdee,
    targetCalories,
    macros: {
      p: proteinG,
      pkcal: proteinKcal,
      c: carbsG,
      ckcal: carbsKcal,
      f: fatG,
      fkcal: fatKcal
    }
  };
  
  // Automatically add the weight to weight history if it is empty or different from last log
  const todayStr = new Date().toISOString().split('T')[0];
  const lastLog = state.weightHistory[state.weightHistory.length - 1];
  if (!lastLog || lastLog.date !== todayStr) {
    state.weightHistory.push({
      id: 'w-' + Date.now(),
      date: todayStr,
      weight: weight
    });
  }

  // Save to Local Storage
  saveToLocalStorage();
  
  // Notify user and switch/render
  updateUI();
  
  // Scroll up to dashboard view
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ==========================================
// WORKOUT PLANNER LOGIC
// ==========================================

function populateExercisePresets() {
  const select = document.getElementById('select-exercise-preset');
  if (!select) return;
  
  select.innerHTML = '';
  
  // Create group tags
  Object.keys(PRESET_EXERCISES).forEach(category => {
    const group = document.createElement('optgroup');
    group.label = category;
    
    PRESET_EXERCISES[category].forEach(exercise => {
      const opt = document.createElement('option');
      opt.value = exercise;
      opt.textContent = exercise;
      group.appendChild(opt);
    });
    
    select.appendChild(group);
  });
  
  checkCustomExerciseOption();
}

window.checkCustomExerciseOption = function() {
  const select = document.getElementById('select-exercise-preset');
  const customContainer = document.getElementById('custom-exercise-container');
  if (select && customContainer) {
    if (select.value === 'Eigene Übung...') {
      customContainer.classList.remove('hidden');
    } else {
      customContainer.classList.add('hidden');
    }
  }
};

window.switchWorkoutDay = function(dayId) {
  state.activeWorkoutDay = dayId;
  renderWorkoutPlanner();
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
};

window.openAddDayModal = function() {
  const modal = document.getElementById('add-day-modal');
  modal.classList.remove('hidden');
  setTimeout(() => {
    modal.classList.remove('opacity-0');
    modal.querySelector('.transform').classList.remove('scale-95');
    modal.querySelector('.transform').classList.add('scale-100');
  }, 10);
};

window.closeAddDayModal = function() {
  const modal = document.getElementById('add-day-modal');
  modal.classList.add('opacity-0');
  modal.querySelector('.transform').classList.remove('scale-100');
  modal.querySelector('.transform').classList.add('scale-95');
  setTimeout(() => {
    modal.classList.add('hidden');
    document.getElementById('input-new-day-name').value = '';
  }, 300);
};

window.addNewWorkoutDay = function() {
  const input = document.getElementById('input-new-day-name');
  const name = input.value.trim();
  
  if (!name) {
    alert("Bitte gib einen Namen für den Trainingstag ein.");
    return;
  }
  
  const newDayId = 'day-' + Date.now();
  
  // Initialize empty array for exercises in new day
  state.workoutRoutines[newDayId] = [];
  
  if (!state.workoutRoutineNames) {
    state.workoutRoutineNames = {};
  }
  state.workoutRoutineNames[newDayId] = name;
  
  state.activeWorkoutDay = newDayId;
  saveToLocalStorage();
  closeAddDayModal();
  renderWorkoutPlanner();
};

window.deleteCurrentDay = function() {
  const dayId = state.activeWorkoutDay;
  if (!dayId) return;
  
  const dayName = state.workoutRoutineNames[dayId] || 'Dieser Split';
  if (confirm(`Möchtest du "${dayName}" wirklich löschen? Alle Übungen an diesem Tag gehen verloren.`)) {
    delete state.workoutRoutines[dayId];
    delete state.workoutRoutineNames[dayId];
    
    // Switch to first remaining day
    const remainingDays = Object.keys(state.workoutRoutines);
    if (remainingDays.length > 0) {
      state.activeWorkoutDay = remainingDays[0];
    } else {
      state.activeWorkoutDay = '';
    }
    
    saveToLocalStorage();
    renderWorkoutPlanner();
  }
};

window.clearCurrentRoutine = function() {
  const dayId = state.activeWorkoutDay;
  if (!dayId) return;
  
  if (confirm("Möchtest du wirklich alle Übungen aus diesem Trainingstag löschen?")) {
    state.workoutRoutines[dayId] = [];
    saveToLocalStorage();
    renderWorkoutPlanner();
  }
};

window.addExerciseToActiveDay = function() {
  const dayId = state.activeWorkoutDay;
  if (!dayId) {
    alert("Erstelle zuerst einen Trainingstag.");
    return;
  }
  
  const presetSelect = document.getElementById('select-exercise-preset');
  let exerciseName = presetSelect.value;
  let category = presetSelect.options[presetSelect.selectedIndex].parentNode.label || 'Anderes';
  
  if (exerciseName === 'Eigene Übung...') {
    const customInput = document.getElementById('input-custom-exercise-name');
    exerciseName = customInput.value.trim();
    category = 'Eigene Übungen';
    if (!exerciseName) {
      alert("Bitte gib einen Namen für deine eigene Übung ein.");
      return;
    }
    customInput.value = '';
  }
  
  const sets = parseInt(document.getElementById('input-init-sets').value) || 3;
  const reps = parseInt(document.getElementById('input-init-reps').value) || 10;
  const weight = parseFloat(document.getElementById('input-init-weight').value) || 0;
  
  const newExercise = {
    id: 'ex-' + Date.now(),
    name: exerciseName,
    category: category,
    sets: sets,
    reps: reps,
    weight: weight
  };
  
  if (!state.workoutRoutines[dayId]) {
    state.workoutRoutines[dayId] = [];
  }
  
  state.workoutRoutines[dayId].push(newExercise);
  saveToLocalStorage();
  renderWorkoutPlanner();
  
  // Reset preset selection dropdown to first option
  presetSelect.selectedIndex = 0;
  checkCustomExerciseOption();
};

window.deleteExercise = function(dayId, exerciseId) {
  state.workoutRoutines[dayId] = state.workoutRoutines[dayId].filter(ex => ex.id !== exerciseId);
  saveToLocalStorage();
  renderWorkoutPlanner();
};

window.updateExerciseDetail = function(dayId, exerciseId, field, val) {
  let numberVal = parseFloat(val);
  if (isNaN(numberVal)) numberVal = 0;
  
  const routine = state.workoutRoutines[dayId];
  if (routine) {
    const exercise = routine.find(ex => ex.id === exerciseId);
    if (exercise) {
      exercise[field] = numberVal;
      saveToLocalStorage();
    }
  }
};

// ==========================================
// PROGRESS TRACKER (WEIGHT LOGS) LOGIC
// ==========================================

window.addWeightLog = function(event) {
  event.preventDefault();
  
  const dateInput = document.getElementById('log-date');
  const weightInput = document.getElementById('log-weight');
  
  const date = dateInput.value;
  const weight = parseFloat(weightInput.value);
  
  if (!date || isNaN(weight)) return;
  
  // Check if date already has a log (and overwrite) or insert new
  const existingLogIndex = state.weightHistory.findIndex(log => log.date === date);
  
  if (existingLogIndex > -1) {
    if (confirm(`Es existiert bereits ein Gewichtseintrag für den ${formatGermanDate(date)}. Möchtest du diesen mit ${weight} kg überschreiben?`)) {
      state.weightHistory[existingLogIndex].weight = weight;
    } else {
      return;
    }
  } else {
    state.weightHistory.push({
      id: 'w-' + Date.now(),
      date: date,
      weight: weight
    });
  }
  
  // Sort history chronologically
  state.weightHistory.sort((a, b) => new Date(a.date) - new Date(b.date));
  
  // Update current profile weight if the log is the most recent date
  if (state.profile && isMostRecentDate(date)) {
    state.profile.weight = weight;
    // Recompute calories if profile is set
    recalculateProfileWithNewWeight(weight);
  }
  
  saveToLocalStorage();
  weightInput.value = '';
  
  renderProgressTracker();
  renderDashboard();
};

function isMostRecentDate(dateStr) {
  if (state.weightHistory.length === 0) return true;
  const mostRecent = state.weightHistory.reduce((latest, current) => {
    return new Date(current.date) > new Date(latest.date) ? current : latest;
  });
  return dateStr === mostRecent.date;
}

function recalculateProfileWithNewWeight(newWeight) {
  if (!state.profile) return;
  
  const p = state.profile;
  p.weight = newWeight;
  
  // Recalculate BMR
  let bmr = 0;
  if (p.gender === 'male') {
    bmr = 10 * newWeight + 6.25 * p.height - 5 * p.age + 5;
  } else {
    bmr = 10 * newWeight + 6.25 * p.height - 5 * p.age - 161;
  }
  p.bmr = Math.round(bmr);
  p.tdee = Math.round(p.bmr * p.activityFactor);
  
  let targetCalories = p.tdee;
  if (p.goal === 'build') {
    targetCalories = p.tdee + 400;
  } else if (p.goal === 'cut') {
    targetCalories = Math.max(1200, p.tdee - 500);
  }
  p.targetCalories = Math.round(targetCalories);
  
  let proteinPerKg = p.goal === 'build' ? 2.0 : (p.goal === 'cut' ? 2.2 : 1.8);
  let fatPerKg = p.goal === 'cut' ? 0.8 : 1.0;
  
  let proteinG = Math.round(newWeight * proteinPerKg);
  let fatG = Math.round(newWeight * fatPerKg);
  
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const remainingKcal = Math.max(0, p.targetCalories - (proteinKcal + fatKcal));
  let carbsG = Math.round(remainingKcal / 4);
  const carbsKcal = carbsG * 4;
  
  p.macros = {
    p: proteinG,
    pkcal: proteinKcal,
    c: carbsG,
    ckcal: carbsKcal,
    f: fatG,
    fkcal: fatKcal
  };
}

window.deleteWeightLog = function(id) {
  if (confirm("Diesen Gewichtseintrag löschen?")) {
    state.weightHistory = state.weightHistory.filter(log => log.id !== id);
    
    // Update profile weight to the latest logged weight if history isn't empty
    if (state.weightHistory.length > 0 && state.profile) {
      const sortedHistory = [...state.weightHistory].sort((a, b) => new Date(b.date) - new Date(a.date));
      const latestWeight = sortedHistory[0].weight;
      recalculateProfileWithNewWeight(latestWeight);
    }
    
    saveToLocalStorage();
    renderProgressTracker();
    renderDashboard();
  }
};

window.clearWeightHistory = function() {
  if (confirm("Möchtest du wirklich alle aufgezeichneten Gewichtseinträge unwiderruflich löschen?")) {
    state.weightHistory = [];
    saveToLocalStorage();
    renderProgressTracker();
    renderDashboard();
  }
};

// ==========================================
// RENDERERS & CHART BUILDERS
// ==========================================

function updateUI() {
  // Sync quick header target calorie count
  const quickCal = document.getElementById('quick-target-calories');
  const avatarName = document.getElementById('profile-avatar-name');
  if (state.profile) {
    quickCal.textContent = `${state.profile.targetCalories} kcal`;
    avatarName.textContent = state.profile.gender === 'male' ? 'User (♂)' : 'User (♀)';
  } else {
    quickCal.textContent = '--- kcal';
    avatarName.textContent = 'Setup';
  }

  renderDashboard();
  renderWorkoutPlanner();
  renderProgressTracker();
}

function renderDashboard() {
  const alertBox = document.getElementById('setup-alert');
  const summaryBox = document.getElementById('dashboard-summary');
  const chartsBox = document.getElementById('dashboard-charts');

  if (!state.profile) {
    alertBox.classList.remove('hidden');
    summaryBox.classList.add('hidden');
    chartsBox.classList.add('hidden');
    return;
  }

  // Profile exists: Toggle cards
  alertBox.classList.add('hidden');
  summaryBox.classList.remove('hidden');
  chartsBox.classList.remove('hidden');

  const p = state.profile;

  // Set card contents
  document.getElementById('summary-target-calories').textContent = p.targetCalories;
  document.getElementById('summary-bmr').textContent = p.bmr;
  document.getElementById('summary-tdee').textContent = p.tdee;
  
  // Format goal text
  const goalLabel = p.goal === 'build' ? 'Muskelaufbau' : (p.goal === 'cut' ? 'Fettabbau' : 'Gewicht halten');
  const goalDesc = p.goal === 'build' ? 'Gezielter Kalorienüberschuss (+400 kcal)' : (p.goal === 'cut' ? 'Gesundes Kaloriendefizit (-500 kcal)' : 'Gleichmäßige Energiebilanz');
  document.getElementById('summary-goal').textContent = goalLabel;
  document.getElementById('summary-goal-desc').textContent = goalDesc;

  document.getElementById('summary-weight').textContent = p.weight.toFixed(1);
  document.getElementById('summary-height').textContent = p.height;
  
  // Calculate BMI
  const bmi = p.weight / Math.pow(p.height / 100, 2);
  document.getElementById('summary-bmi').textContent = bmi.toFixed(1);
  
  let bmiLabel = 'Normalgewicht';
  if (bmi < 18.5) bmiLabel = 'Untergewicht';
  else if (bmi >= 25 && bmi < 30) bmiLabel = 'Übergewicht';
  else if (bmi >= 30) bmiLabel = 'Adipositas';
  document.getElementById('summary-bmi-label').textContent = bmiLabel;

  // Set macro list values
  document.getElementById('macro-protein-g').textContent = `${p.macros.p} g`;
  document.getElementById('macro-protein-kcal').textContent = `${p.macros.pkcal} kcal`;
  document.getElementById('macro-carbs-g').textContent = `${p.macros.c} g`;
  document.getElementById('macro-carbs-kcal').textContent = `${p.macros.ckcal} kcal`;
  document.getElementById('macro-fat-g').textContent = `${p.macros.f} g`;
  document.getElementById('macro-fat-kcal').textContent = `${p.macros.fkcal} kcal`;
  
  document.getElementById('chart-total-kcal').textContent = p.targetCalories;

  // Draw doughnut chart
  updateMacroChart();
}

function updateMacroChart() {
  const canvas = document.getElementById('macroChart');
  if (!canvas || !state.profile) return;
  
  const ctx = canvas.getContext('2d');
  
  if (macroChartInstance) {
    macroChartInstance.destroy();
  }
  
  const p = state.profile;
  
  macroChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Protein', 'Kohlenhydrate', 'Fett'],
      datasets: [{
        data: [p.macros.p * 4, p.macros.c * 4, p.macros.f * 9], // Data represented in calories
        backgroundColor: [
          '#10B981', // emerald (protein)
          '#06B6D4', // cyan (carbs)
          '#F59E0B'  // amber (fat)
        ],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      cutout: '80%',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const kcal = context.raw || 0;
              const total = p.targetCalories;
              const percentage = Math.round((kcal / total) * 100);
              
              // Calculate grams
              let grams = 0;
              if (label === 'Protein' || label === 'Kohlenhydrate') grams = Math.round(kcal / 4);
              else grams = Math.round(kcal / 9);
              
              return ` ${label}: ${grams}g (${kcal} kcal, ${percentage}%)`;
            }
          },
          backgroundColor: '#1E293B',
          titleFont: { size: 10 },
          bodyFont: { size: 11, family: 'Outfit' },
          padding: 10,
          cornerRadius: 8,
          borderColor: '#334155',
          borderWidth: 1
        }
      }
    }
  });
}

function renderWorkoutPlanner() {
  const tabsContainer = document.getElementById('workout-days-tabs');
  const tableBody = document.getElementById('workout-exercises-body');
  const emptyState = document.getElementById('exercises-empty-state');
  const currentDayLabel = document.getElementById('current-workout-day-name');
  
  if (!tabsContainer || !tableBody || !emptyState) return;

  // Clear tabs
  tabsContainer.innerHTML = '';
  
  const dayIds = Object.keys(state.workoutRoutines);
  
  // Render tabs
  dayIds.forEach(dayId => {
    const dayName = state.workoutRoutineNames[dayId] || dayId;
    const btn = document.createElement('button');
    btn.onclick = () => switchWorkoutDay(dayId);
    btn.className = `flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap border ${
      state.activeWorkoutDay === dayId 
        ? 'active-tab-btn' 
        : 'text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800'
    }`;
    
    // Add split icon
    const icon = document.createElement('i');
    icon.setAttribute('data-lucide', 'dumbbell');
    icon.className = 'w-3.5 h-3.5';
    btn.appendChild(icon);
    
    const textSpan = document.createElement('span');
    textSpan.textContent = dayName;
    btn.appendChild(textSpan);
    
    tabsContainer.appendChild(btn);
  });

  // Check if active workout day is valid, else choose first
  if (dayIds.length > 0 && !dayIds.includes(state.activeWorkoutDay)) {
    state.activeWorkoutDay = dayIds[0];
  }

  const activeDayId = state.activeWorkoutDay;
  const deleteDayBtn = document.getElementById('btn-delete-split');

  if (!activeDayId) {
    currentDayLabel.textContent = 'Kein Trainingstag vorhanden';
    tableBody.innerHTML = '';
    emptyState.classList.remove('hidden');
    if (deleteDayBtn) deleteDayBtn.classList.add('hidden');
    return;
  }

  if (deleteDayBtn) deleteDayBtn.classList.remove('hidden');
  currentDayLabel.textContent = state.workoutRoutineNames[activeDayId] || activeDayId;

  // Render Exercise Rows
  const exercises = state.workoutRoutines[activeDayId] || [];
  tableBody.innerHTML = '';
  
  if (exercises.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
    
    exercises.forEach(ex => {
      const row = document.createElement('tr');
      row.className = 'border-b border-slate-800/60 hover:bg-slate-900/10 transition duration-150';
      
      row.innerHTML = `
        <td class="py-4 px-6">
          <div class="font-bold text-slate-200">${ex.name}</div>
          <div class="text-[10px] text-brand-cyan uppercase tracking-wider font-semibold">${ex.category}</div>
        </td>
        <td class="py-4 px-6">
          <input type="number" min="1" max="15" value="${ex.sets}" 
            onchange="updateExerciseDetail('${activeDayId}', '${ex.id}', 'sets', this.value)"
            class="w-16 bg-slate-900/60 border border-slate-800 text-center py-1.5 px-2 rounded-lg text-slate-100 focus:outline-none focus:border-brand-green/80 text-sm font-semibold">
        </td>
        <td class="py-4 px-6">
          <input type="number" min="1" max="100" value="${ex.reps}" 
            onchange="updateExerciseDetail('${activeDayId}', '${ex.id}', 'reps', this.value)"
            class="w-16 bg-slate-900/60 border border-slate-800 text-center py-1.5 px-2 rounded-lg text-slate-100 focus:outline-none focus:border-brand-green/80 text-sm font-semibold">
        </td>
        <td class="py-4 px-6">
          <div class="relative w-28">
            <input type="number" step="0.5" min="0" max="500" value="${ex.weight}" 
              onchange="updateExerciseDetail('${activeDayId}', '${ex.id}', 'weight', this.value)"
              class="w-full bg-slate-900/60 border border-slate-800 text-left pl-3 pr-8 py-1.5 rounded-lg text-slate-100 focus:outline-none focus:border-brand-green/80 text-sm font-bold">
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-semibold">kg</span>
          </div>
        </td>
        <td class="py-4 px-6 text-center">
          <button onclick="deleteExercise('${activeDayId}', '${ex.id}')" 
            class="w-8 h-8 rounded-lg bg-slate-900 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/20 text-slate-400 hover:text-rose-400 flex items-center justify-center transition">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </td>
      `;
      
      tableBody.appendChild(row);
    });
  }

  // Recreate Lucide Icons for dynamic table rows
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderProgressTracker() {
  const historyContainer = document.getElementById('weight-history-list');
  const emptyHistory = document.getElementById('weight-history-empty');
  
  if (!historyContainer || !emptyHistory) return;

  historyContainer.innerHTML = '';
  
  if (state.weightHistory.length === 0) {
    emptyHistory.classList.remove('hidden');
    document.getElementById('weight-chart-empty-overlay').classList.remove('hidden');
    
    // Destroy chart if active
    if (weightChartInstance) {
      weightChartInstance.destroy();
      weightChartInstance = null;
    }
    return;
  }
  
  emptyHistory.classList.add('hidden');
  
  // Render list (reversed chronologically for list view)
  const listItems = [...state.weightHistory].reverse();
  
  listItems.forEach((log, index) => {
    const item = document.createElement('div');
    item.className = 'bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between hover:bg-slate-900/60 transition';
    
    // Compute change from previous log (index-wise in timeline)
    const originalIndex = state.weightHistory.findIndex(h => h.id === log.id);
    let diffHtml = '';
    
    if (originalIndex > 0) {
      const prevLog = state.weightHistory[originalIndex - 1];
      const diff = log.weight - prevLog.weight;
      if (diff > 0) {
        diffHtml = `<span class="text-xs text-rose-400 font-semibold flex items-center gap-0.5"><i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>+${diff.toFixed(1)} kg</span>`;
      } else if (diff < 0) {
        diffHtml = `<span class="text-xs text-brand-green font-semibold flex items-center gap-0.5"><i data-lucide="arrow-down-left" class="w-3.5 h-3.5"></i>${diff.toFixed(1)} kg</span>`;
      } else {
        diffHtml = `<span class="text-xs text-slate-500 font-semibold">0.0 kg</span>`;
      }
    } else {
      diffHtml = `<span class="text-xs text-slate-600 font-semibold">Start</span>`;
    }

    item.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-brand-cyan">
          <i data-lucide="scale" class="w-4.5 h-4.5"></i>
        </div>
        <div>
          <span class="block text-sm font-semibold text-slate-200">${formatGermanDate(log.date)}</span>
          ${diffHtml}
        </div>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-lg font-black tracking-tight text-slate-100">${log.weight.toFixed(1)} <span class="text-xs text-slate-400 font-medium">kg</span></span>
        <button onclick="deleteWeightLog('${log.id}')" class="text-slate-500 hover:text-rose-400 transition p-1">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
    `;
    
    historyContainer.appendChild(item);
  });
  
  // Recreate Lucide Icons for dynamic weight history list
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Render weight history chart
  updateWeightChart();
}

function updateWeightChart() {
  const canvas = document.getElementById('weightTrendChart');
  const overlay = document.getElementById('weight-chart-empty-overlay');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  if (state.weightHistory.length < 2) {
    overlay.classList.remove('hidden');
    if (weightChartInstance) {
      weightChartInstance.destroy();
      weightChartInstance = null;
    }
    return;
  }
  
  overlay.classList.add('hidden');
  
  if (weightChartInstance) {
    weightChartInstance.destroy();
  }
  
  const dates = state.weightHistory.map(log => formatGermanDate(log.date));
  const weights = state.weightHistory.map(log => log.weight);
  
  weightChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dates,
      datasets: [{
        label: 'Gewicht (kg)',
        data: weights,
        borderColor: '#06B6D4', // cyan accent
        backgroundColor: 'rgba(6, 182, 212, 0.05)',
        fill: true,
        tension: 0.35,
        borderWidth: 3,
        pointBackgroundColor: '#06B6D4',
        pointBorderColor: '#090D16',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#1E293B',
          titleFont: { size: 10, family: 'Outfit' },
          bodyFont: { size: 12, family: 'Outfit', weight: 'bold' },
          padding: 10,
          cornerRadius: 8,
          borderColor: '#334155',
          borderWidth: 1,
          callbacks: {
            label: function(context) {
              return ` Gewicht: ${context.raw.toFixed(1)} kg`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(51, 65, 85, 0.2)',
            drawBorder: false
          },
          ticks: {
            color: '#94A3B8',
            font: { family: 'Outfit', size: 10 }
          }
        },
        y: {
          grid: {
            color: 'rgba(51, 65, 85, 0.2)',
            drawBorder: false
          },
          ticks: {
            color: '#94A3B8',
            font: { family: 'Outfit', size: 10 },
            callback: function(val) {
              return val + ' kg';
            }
          }
        }
      }
    }
  });
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatGermanDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}.${month}.${year}`;
}
