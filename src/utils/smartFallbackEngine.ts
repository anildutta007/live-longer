import {
  DailyProgress,
  DailyScheduleItem,
  ExerciseRecommendation,
  LongevityPillar,
  LongevityPlan,
  MealPlanItem,
  UserProfile,
} from '../types';
import { VERIFIED_EXERCISE_CATALOG, resolveCatalogVideo } from '../data/exerciseCatalog';
import { ScheduleTimeEvaluation } from './timeCoach';

export function buildClinicalFallbackPlan(profile: UserProfile): LongevityPlan {
  const {
    name,
    age,
    mobilityLevel,
    dietCategory,
    allowedMeats,
    eggPreference,
    medicalConditions,
  } = profile;

  const hasCholesterol = medicalConditions.includes('high-cholesterol');
  const hasVitD = medicalConditions.includes('vitamin-d-deficiency');
  const hasVitB12 = medicalConditions.includes('vitamin-b12-deficiency');
  const hasPreDiabetes = medicalConditions.includes('pre-diabetic');
  const hasDiabetes = medicalConditions.includes('diabetic');
  const hasSugarIssue = hasPreDiabetes || hasDiabetes;
  const hasBP = medicalConditions.includes('hypertension');
  const hasJointPain =
    medicalConditions.includes('joint-stiffness') || mobilityLevel === 'limited-mobility';

  const isVeg = dietCategory === 'vegetarian';
  const eatsFish = !isVeg && allowedMeats.includes('fish-seafood');
  const eatsChicken = !isVeg && allowedMeats.includes('chicken');
  const eatsTurkey = !isVeg && allowedMeats.includes('turkey');
  const eatsLeanPoultry = eatsChicken || eatsTurkey;
  const anyAllowedMeatLabel = !isVeg
    ? allowedMeats.includes('fish-seafood')
      ? 'grilled omega-3 fish (salmon, mackerel, or sardine)'
      : allowedMeats.includes('chicken')
      ? 'skinless grilled herb chicken breast'
      : allowedMeats.includes('turkey')
      ? 'lean roasted turkey breast'
      : allowedMeats.includes('mutton-lamb')
      ? 'lean slow-simmered mutton stew (trimmed of visible fat)'
      : allowedMeats.includes('beef')
      ? 'extra-lean grass-fed beef tenderloin'
      : 'lean trimmed pork tenderloin'
    : '';

  // 1. Age Stage Headline & Executive Summary
  const ageStageHeadline =
    age < 35
      ? `Age ${age} Peak Metabolic & Joint Reserve Protocol`
      : age < 50
      ? `Age ${age} Vitality, Muscle & Insulin Protection Blueprint`
      : age < 65
      ? `Age ${age} Cardiovascular, Joint Mobility & Longevity Protocol`
      : `Age ${age} Active Independence, Balance & Lifelong Mobility Plan`;

  const condLabels: string[] = [];
  if (hasCholesterol) condLabels.push('cholesterol balance');
  if (hasVitD) condLabels.push('Vitamin D restoration');
  if (hasVitB12) condLabels.push('Vitamin B12 nerve support');
  if (hasPreDiabetes) condLabels.push('pre-diabetic glucose stability');
  if (hasDiabetes) condLabels.push('diabetic glycemic control');
  if (hasBP) condLabels.push('healthy blood pressure');
  if (hasJointPain) condLabels.push('gentle joint protection');

  const executiveSummary =
    condLabels.length > 0
      ? `Designed specifically for ${name} at age ${age}, this daily routine pairs joint-lubricating mobility and age-appropriate strength work with a ${
          isVeg ? 'strictly vegetarian' : 'customized non-vegetarian'
        } meal plan targeting ${condLabels.join(', ')} to keep you mobile and disease-free.`
      : `Designed for ${name} at age ${age}, this proactive longevity blueprint combines daily joint mobility, muscle-preserving resistance work, balance training, and anti-inflammatory ${
          isVeg ? 'vegetarian' : 'whole-food'
        } nutrition for decades of active independence.`;

  // 2. Key Medical Alerts
  const keyMedicalAlerts: string[] = [];
  if (hasCholesterol) {
    keyMedicalAlerts.push(
      `High Cholesterol Focus: Aim for 25–35g of soluble fiber daily (oats, lentils, flaxseeds, okra, psyllium) to bind LDL cholesterol in the gut${
        eggPreference === 'whole-eggs'
          ? ', and keep whole egg yolks moderate (or pair 1 whole egg with extra egg whites).'
          : '.'
      }`
    );
  }
  if (hasVitD) {
    keyMedicalAlerts.push(
      'Vitamin D Deficiency: Get 15–20 minutes of direct morning sunlight (arms/legs exposed before 10 AM) and pair Vitamin D foods or doctor-advised D3 supplementation with healthy fats for absorption.'
    );
  }
  if (hasVitB12) {
    keyMedicalAlerts.push(
      isVeg
        ? 'Vitamin B12 + Vegetarian Alert: Plant foods naturally lack B12 — prioritize B12-fortified nutritional yeast, fortified dairy/plant milk, curd/paneer, and ask your doctor about sublingual methylcobalamin B12.'
        : 'Vitamin B12 Restoration: Include bioavailable B12 sources at meals and check serum B12 & homocysteine annually, as stomach absorption naturally declines with age.'
    );
  }
  if (hasSugarIssue) {
    keyMedicalAlerts.push(
      `${
        hasDiabetes ? 'Diabetic' : 'Pre-Diabetic'
      } Glucose Shield: Always eat fiber/vegetables and protein BEFORE complex carbohydrates, and take a 10-minute gentle walk within 15–20 minutes after lunch and dinner to clear blood glucose.`
    );
  }
  if (keyMedicalAlerts.length === 0) {
    keyMedicalAlerts.push(
      `Age ${age} Longevity Rule: Preserving leg strength, single-leg balance, and daily spinal/hip mobility is the #1 safeguard for lifelong physical independence.`
    );
    keyMedicalAlerts.push(
      'Metabolic Protection: Front-load protein and fiber at breakfast and take short movement breaks every 60 minutes of sitting.'
    );
  }

  // 3. Choose 6 Verified Video Exercises Tailored to Age, Mobility & Medical Profile
  const selectedIds: string[] = [];
  selectedIds.push('cat-cow'); // Universal gentle spinal mobility

  if (age >= 55 || hasJointPain) {
    selectedIds.push('chair-sit-to-stand');
    selectedIds.push('wall-pushup');
  } else {
    selectedIds.push('bodyweight-squat');
    selectedIds.push('glute-bridge');
  }

  if (hasSugarIssue) {
    selectedIds.push('post-meal-walk');
    selectedIds.push('calf-heel-raises'); // Soleus muscle glucose pump!
  } else {
    selectedIds.push('brisk-walking-zone2');
    selectedIds.push(age >= 45 ? 'single-leg-balance' : 'worlds-greatest-stretch');
  }

  if (!selectedIds.includes('single-leg-balance') && age >= 50) {
    selectedIds.push('single-leg-balance');
  } else if (!selectedIds.includes('thoracic-rotation')) {
    selectedIds.push('thoracic-rotation');
  }

  if (selectedIds.length < 6) {
    selectedIds.push('diaphragmatic-breathing');
  }

  const exercises: ExerciseRecommendation[] = selectedIds.slice(0, 6).map((cid, index) => {
    const entry =
      resolveCatalogVideo(cid) || VERIFIED_EXERCISE_CATALOG[index % VERIFIED_EXERCISE_CATALOG.length];

    const isGentle = age >= 65 || hasJointPain || cid === 'cat-cow';

    const formMap: Record<string, string[]> = {
      'cat-cow': [
        'Start on hands and knees (or seated upright on a chair if kneeling is uncomfortable).',
        'Inhale slowly as you gently drop your belly, lift your chest, and draw shoulders back.',
        'Exhale slowly as you round your upper back toward the ceiling and tuck your chin lightly.',
        'Move smoothly through a pain-free range for 8 to 10 slow breaths.',
      ],
      'chair-sit-to-stand': [
        'Sit near the front edge of a sturdy chair with feet hip-width apart and heels planted.',
        'Lean your chest slightly forward over your toes while bracing your core.',
        'Press through your heels to stand tall and squeeze your glutes at the top.',
        'Lower your hips back down slowly over 3 seconds without plopping onto the seat.',
      ],
      'bodyweight-squat': [
        'Stand with feet shoulder-width apart and toes turned slightly outward.',
        'Keep your chest proud and push your hips back as if sitting into an invisible chair.',
        'Lower until thighs are comfortable (or parallel) while keeping knees tracking over toes.',
        'Drive through mid-foot and heels to stand tall.',
      ],
      'glute-bridge': [
        'Lie on your back with knees bent and feet flat on the floor hip-width apart.',
        'Gently flatten your lower back by tightening your abdominal muscles.',
        'Drive through your heels to lift your hips until knees, hips, and shoulders align.',
        'Pause 2 seconds squeezing glutes, then lower with control.',
      ],
      'wall-pushup': [
        'Stand an arm’s length from a wall with palms flat at shoulder height and width.',
        'Keep your body in a straight plank line from head to heels.',
        'Bend elbows at a 45-degree angle to bring your chest slowly toward the wall.',
        'Press firmly back to the start while exhaling.',
      ],
      'post-meal-walk': [
        'Begin walking at an easy, comfortable pace 15 minutes after finishing lunch or dinner.',
        'Stand tall with eyes forward, shoulders relaxed, and arms swinging naturally.',
        'Maintain an easy conversational rhythm where you can speak full sentences effortlessly.',
        'Continue for 10 to 15 minutes to let active leg muscles soak up post-meal blood sugar.',
      ],
      'calf-heel-raises': [
        'Stand tall lightly holding the back of a chair or counter for balance.',
        'Press evenly through the balls of both feet to lift your heels high.',
        'Hold for 2 seconds at the top to activate the soleus venous & glucose pump.',
        'Lower heels slowly over 3 seconds back to the floor.',
      ],
      'brisk-walking-zone2': [
        'Walk outdoors or indoors with tall posture, landing softly from heel to toe.',
        'Pick a brisk Zone-2 pace where your breathing deepens slightly but you can still talk.',
        'Swing arms gently from the shoulders to mobilize your upper spine.',
        'Finish with 2 minutes of slower cool-down steps.',
      ],
      'single-leg-balance': [
        'Stand next to a kitchen counter or sturdy chair back with fingertips hovering nearby.',
        'Fix your gaze on a stationary point straight ahead.',
        'Shift weight onto your left foot and lift your right foot 2 inches off the floor for 20–30 seconds.',
        'Keep hips level and breathe calmly, then switch legs.',
      ],
      'thoracic-rotation': [
        'Lie on your side with knees bent together at 90 degrees and arms extended straight in front.',
        'Inhale and sweep your top arm up and over toward the floor on the opposite side.',
        'Follow your hand with your eyes while keeping knees stacked together.',
        'Exhale back to start and repeat smoothly on both sides.',
      ],
      'worlds-greatest-stretch': [
        'Step forward into a controlled lunge and place your opposite hand on the floor (or an elevated chair seat).',
        'Keep your back knee comfortable and lengthen your spine.',
        'Rotate your front-side arm up toward the ceiling, opening your chest and upper back.',
        'Return hand down, step back smoothly, and switch sides.',
      ],
      'diaphragmatic-breathing': [
        'Sit tall or lie comfortably with one hand on your chest and one hand on your belly.',
        'Inhale gently through your nose for 4 seconds, feeling only your belly rise.',
        'Exhale slowly through pursed lips or nose for 6 seconds as your belly falls.',
        'Continue for 5 calm minutes to lower cortisol and blood pressure.',
      ],
    };

    return {
      id: `ex-${index + 1}`,
      catalogExerciseId: entry.id,
      name: entry.name,
      category: entry.category,
      setsAndReps: entry.defaultDurationOrReps,
      frequency: 'Daily',
      intensity: isGentle ? 'Gentle' : 'Moderate',
      whyRecommendedForAgeAndHealth:
        cid === 'post-meal-walk' || cid === 'calf-heel-raises'
          ? `Directly activates lower-body muscle glucose uptake at age ${age}, blunting post-meal blood sugar & triglyceride spikes while lubricating ankle and knee joints.`
          : cid === 'single-leg-balance' || cid === 'chair-sit-to-stand'
          ? `Essential longevity movement at age ${age} to preserve lower-body power, joint stability, and fall-proof balance independence.`
          : `Restores pain-free synovial joint lubrication, posture alignment, and muscular resilience tailored to age ${age}.`,
      stepByStepForm: formMap[entry.id] || [
        'Set up with tall, neutral spine alignment and relaxed shoulders.',
        'Move slowly and deliberately through a comfortable, pain-free range of motion.',
        'Coordinate steady nasal breathing — never hold your breath.',
        'Rest 30–45 seconds between sets and focus on form quality over speed.',
      ],
      safetyPrecautions: hasJointPain
        ? 'Move strictly within a pain-free range; use a cushion or sturdy chair support and stop if you feel sharp joint pain.'
        : 'Keep breathing steady throughout; stand near a wall or sturdy chair during balance movements.',
      youtubeVideoId: entry.videoId,
      youtubeSearchQuery: `${entry.name} physical therapy demonstration`,
    };
  });

  // 4. Diet-Strict Therapeutic Meals (Honoring Veg/Non-Veg + Allowed Meats + Egg Rule + Medical Conditions!)
  const breakfastDish = (() => {
    if (eggPreference === 'whole-eggs') {
      return hasCholesterol
        ? {
            title: 'Steel-Cut Oats Bowl + 1 Whole Egg & 2 Egg Whites Veggie Scramble',
            ings: [
              '1/2 cup rolled or steel-cut oats cooked with cinnamon, 1 tbsp ground flaxseed & walnuts',
              '1 whole egg + 2 egg whites scrambled with spinach, tomatoes & turmeric in 1 tsp olive oil',
              hasVitB12 ? '1/2 cup B12-fortified unsweetened milk or curd on the side' : 'Green tea or warm lemon water',
            ],
            nutr: 'High soluble beta-glucan fiber, 22g complete protein, Vitamin D, B12 & omega-3 ALA',
            med: 'Oat beta-glucans actively lower LDL cholesterol while limiting to 1 yolk keeps dietary cholesterol balanced.',
            alt: 'Savory vegetable oats upma with 1 boiled egg and 5 soaked almonds',
          }
        : {
            title: 'Spinach, Mushroom & 2-Whole-Egg Protein Omelette with Whole-Grain Toast',
            ings: [
              '2 whole eggs whisked with sautéed spinach, UV-mushrooms, bell peppers & black pepper',
              '1 slice sprouted multigrain or sourdough toast with 1/4 avocado (or 6 soaked almonds)',
              '1 cup unsweetened green tea or fortified milk',
            ],
            nutr: '20g bioavailable protein, natural Vitamin D, Vitamin B12, choline & lutein',
            med: 'Whole eggs & mushrooms supply natural Vitamin D and B12 while protein prevents morning glucose spikes.',
            alt: '2 poached eggs over sautéed greens with a small bowl of steel-cut oats',
          };
    }

    if (eggPreference === 'egg-whites-only') {
      return {
        title: 'Heart-Smart 3-Egg-White Veggie Omelette & Soluble-Fiber Oats',
        ings: [
          '3–4 egg whites cooked with spinach, tomatoes, onions, herbs & 1 tsp cold-pressed olive oil',
          '1/2 cup warm oats topped with 1 tbsp chia/flaxseeds & berries (or diced apple)',
          hasVitB12 ? '1 glass B12-fortified soy/almond or low-fat dairy milk' : 'Warm herbal or green tea',
        ],
        nutr: 'Zero-cholesterol lean albumin protein (22g), high soluble fiber & plant omega-3s',
        med: 'Delivers pure muscle-preserving protein with zero dietary cholesterol and steady glycemic release.',
        alt: 'Moong dal chilla (savory lentil crepe) stuffed with herbs + 2 boiled egg whites',
      };
    }

    // Strictly NO EGGS!
    return {
      title: 'Egg-Free Savory Moong Lentil Chilla (or Tofu/Paneer Bhurji) & Flax Oats',
      ings: [
        '2 savory green-moong dal crepes (or 100g low-fat paneer/tofu scramble) with spinach, ginger & coriander',
        '1 tbsp ground flaxseeds + 5 walnuts for omega-3 heart & joint protection',
        hasVitB12
          ? '1 cup B12-fortified plant/dairy milk or 1 tsp B12-fortified nutritional yeast sprinkled on top'
          : '1 small bowl plain probiotic curd / unsweetened yogurt',
      ],
      nutr: '100% egg-free plant protein (20g), soluble fiber, magnesium & fortified B12/D support',
      med: 'Low-glycemic lentil & flax fiber keeps blood sugar flat and naturally sweeps LDL cholesterol.',
      alt: 'Warm cinnamon steel-cut oats cooked in fortified soy/dairy milk with pumpkin seeds, chia & walnuts',
    };
  })();

  const lunchDish = (() => {
    if (!isVeg && eatsFish) {
      return {
        title: 'Omega-3 Grilled Fish Plate with Leafy Greens, Lentils & Quinoa/Brown Rice',
        ings: [
          '120–140g grilled salmon, mackerel, sardine, or sea bass seasoned with lemon, turmeric & garlic',
          '2 cups crunchy mixed salad (cucumber, greens, tomatoes, olive oil & apple cider vinegar)',
          '1/2 cup cooked brown rice, millet (ragi/jowar), or quinoa + 1/2 cup dal/lentil soup',
        ],
        nutr: 'Rich EPA/DHA omega-3s, natural Vitamin D, Vitamin B12, 32g lean protein & high fiber',
        med: 'Fatty fish simultaneously raises Vitamin D and B12 levels while reducing triglycerides and joint inflammation.',
        alt: eatsLeanPoultry
          ? 'Grilled herb chicken/turkey breast with millet roti, sautéed okra/greens & cucumber salad'
          : 'Baked white fish with steamed broccoli, olive oil & black bean/lentil salad',
      };
    }

    if (!isVeg) {
      return {
        title: `Balanced Longevity Bowl with ${anyAllowedMeatLabel}, Greens & Whole Millet/Quinoa`,
        ings: [
          `120g ${anyAllowedMeatLabel} cooked with turmeric, garlic & minimal olive oil (never deep-fried)`,
          '2 cups non-starchy vegetables (steamed broccoli, French beans, okra, or leafy spinach salad)',
          '1/2 cup cooked millet, quinoa, or 1 multigrain roti eaten AFTER your salad & protein',
        ],
        nutr: '30g complete protein, Vitamin B12, iron, zinc & slow-digesting complex fiber',
        med: 'Eating fiber greens and lean protein first reduces post-lunch glucose spikes by up to 40%.',
        alt: 'Clear vegetable & lentil soup + grilled lean meat salad bowl with olive-lemon dressing',
      };
    }

    // Vegetarian Lunch
    return {
      title: 'Longevity Vegetarian Thali: Chickpea/Rajma & Spinach Dal, Millet Roti & Crunchy Salad',
      ings: [
        '1 bowl thick yellow/black lentil dal or chickpea curry cooked with spinach, tomatoes & cumin',
        '1 large plate raw cucumber, carrot & leafy greens starter salad with lemon & 1 tsp flax oil',
        '1–2 whole-grain millet (jowar/bajra/ragi) rotis or 1/2 cup quinoa + 1/2 cup low-fat probiotic curd',
      ],
      nutr: 'Plant protein + prebiotic soluble fiber, calcium, potassium, B12 from curd & polyphenols',
      med: 'Legume + millet pairing forms complete amino acids while soluble fiber lowers LDL cholesterol and HbA1c.',
      alt: 'Quinoa, black-bean, roasted bell-pepper & tofu power bowl with tahini-lemon dressing',
    };
  })();

  const dinnerDish = (() => {
    if (!isVeg && (eatsFish || eatsLeanPoultry)) {
      const proteinPick = eatsFish
        ? 'steamed/grilled white fish or salmon'
        : eatsChicken
        ? 'tender poached/grilled lemon-herb chicken breast'
        : 'lean roasted turkey breast';
      return {
        title: `Light Anti-Inflammatory ${proteinPick} & Sautéed Garlic Greens`,
        ings: [
          `110–130g ${proteinPick} with turmeric, black pepper & herbs`,
          '1.5 cups sautéed zucchini, mushrooms, spinach, broccoli & bell peppers in 1 tsp olive oil',
          '1 bowl warm clear vegetable & lentil broth (light carbs at night for overnight insulin sensitivity)',
        ],
        nutr: 'High repair protein, low glycemic load, Vitamin D (mushrooms/fish), B12 & antioxidants',
        med: 'Keeping dinner light and early (2.5–3 hours before bed) improves overnight blood sugar, cholesterol synthesis & deep sleep.',
        alt: 'Warm chicken/fish & vegetable clear soup with half a small sweet potato or millet toast',
      };
    }

    return {
      title: 'Light Evening Moong Dal Khichdi / Tofu-Mushroom Stir-Fry & Steamed Greens',
      ings: [
        '100g grilled tofu or low-fat paneer (or 1 bowl light yellow moong dal & vegetable soup)',
        '1.5 cups sautéed UV-exposed mushrooms, broccoli, bottle gourd (lauki) & leafy greens with garlic',
        hasVitB12
          ? '1 tbsp B12-fortified nutritional yeast stirred into warm soup for savory umami & nerve support'
          : '1 tsp toasted pumpkin & sesame seeds on top',
      ],
      nutr: 'Easy-to-digest evening protein, prebiotic fiber, magnesium & joint-soothing phytonutrients',
      med: 'Gentle on evening digestion, prevents overnight glucose elevation, and supports muscle/cartilage repair during sleep.',
      alt: 'Clear tomato-lentil soup with sautéed spinach, mushrooms & crumbled paneer/tofu',
    };
  })();

  const meals: MealPlanItem[] = [
    {
      mealType: 'Early Morning',
      suggestedTiming: '07:00 AM',
      dishTitle: 'Warm Hydration Elixir + Soaked Walnuts & Almonds',
      ingredientsAndPortions: [
        '1–2 glasses warm water (add a pinch of cinnamon & 1 tsp soaked fenugreek/chia seeds if managing sugar or cholesterol)',
        '5 soaked peeled almonds + 2 walnut halves',
      ],
      nutritionHighlights: 'Plant omega-3s, soluble mucilage fiber, vitamin E & cellular rehydration',
      medicalBenefitNote:
        'Rehydrates spinal discs and joint cartilage after sleep while priming insulin and lipid receptors.',
      alternativeOption: 'Warm lemon water + 1 tbsp soaked chia or flaxseeds',
    },
    {
      mealType: 'Breakfast',
      suggestedTiming: '08:30 AM',
      dishTitle: breakfastDish.title,
      ingredientsAndPortions: breakfastDish.ings,
      nutritionHighlights: breakfastDish.nutr,
      medicalBenefitNote: breakfastDish.med,
      alternativeOption: breakfastDish.alt,
    },
    {
      mealType: 'Mid-Morning',
      suggestedTiming: '11:00 AM',
      dishTitle: hasVitB12
        ? 'Fortified Kefir / Buttermilk (Chaas) or Fortified Soy Smoothie + Low-GI Fruit'
        : 'Antioxidant Green Tea + 1 Low-GI Apple or Guava with Pumpkin Seeds',
      ingredientsAndPortions: [
        hasSugarIssue
          ? '1 small guava, green apple, or 1/2 cup berries (low glycemic index)'
          : '1 seasonal whole fruit (apple, berries, orange, or pomegranate)',
        hasVitB12
          ? '1 glass unsweetened B12/D-fortified plant milk or spiced probiotic buttermilk'
          : '1 tbsp raw pumpkin & sunflower seeds',
      ],
      nutritionHighlights: 'Vitamin C for joint collagen synthesis, pectin fiber, zinc & probiotics',
      medicalBenefitNote:
        'Vitamin C + zinc directly support tendon and cartilage collagen while pectin fiber binds cholesterol.',
      alternativeOption: 'Roasted makhana (fox nuts) or a small bowl of cucumber sticks with hummus',
    },
    {
      mealType: 'Lunch',
      suggestedTiming: '01:15 PM',
      dishTitle: lunchDish.title,
      ingredientsAndPortions: lunchDish.ings,
      nutritionHighlights: lunchDish.nutr,
      medicalBenefitNote: lunchDish.med,
      alternativeOption: lunchDish.alt,
    },
    {
      mealType: 'Evening Snack',
      suggestedTiming: '04:45 PM',
      dishTitle: 'Roasted Chickpeas (Chana) / Edamame & Anti-Inflammatory Ginger-Turmeric Tea',
      ingredientsAndPortions: [
        '1/3 cup crunchy roasted chickpeas or steamed edamame',
        '1 cup warm ginger, tulsi, or turmeric herbal tea (unsweetened)',
      ],
      nutritionHighlights: '8g fiber-rich snack protein + curcumin & gingerol joint anti-inflammatories',
      medicalBenefitNote:
        'Prevents 5 PM energy crashes and evening overeating while soothing joint stiffness.',
      alternativeOption:
        eggPreference !== 'no-eggs'
          ? '2 boiled egg whites with black pepper & cucumber slices'
          : 'Handful of roasted makhana with a pinch of turmeric & black pepper',
    },
    {
      mealType: 'Dinner',
      suggestedTiming: '07:30 PM',
      dishTitle: dinnerDish.title,
      ingredientsAndPortions: dinnerDish.ings,
      nutritionHighlights: dinnerDish.nutr,
      medicalBenefitNote: dinnerDish.med,
      alternativeOption: dinnerDish.alt,
    },
  ];

  // 5. Chronological Time-of-Day Daily Schedule (9 Blocks from 07:00 AM to 09:45 PM)
  const dailySchedule: DailyScheduleItem[] = [
    {
      id: 'sched-1',
      timeOfDay: '07:00 AM',
      period: 'Morning',
      title: 'Wake-Up Joint Hydration & Morning Sunlight Walk',
      category: 'sunlight-hydration',
      description:
        'Drink 1–2 glasses of warm water with soaked walnuts/almonds, then step outside into natural morning sunlight for 15 minutes.',
      whyItMattersForYou: hasVitD
        ? 'Morning UVB + daylight anchors circadian sleep rhythm and directly supports your Vitamin D levels and bone calcium uptake.'
        : 'Rehydrates intervertebral spinal discs and sets your circadian cortisol/melatonin clock for deep sleep tonight.',
    },
    {
      id: 'sched-2',
      timeOfDay: '07:30 AM',
      period: 'Morning',
      title: '10-Minute Morning Spine & Joint Lubrication Flow',
      category: 'mobility',
      description:
        'Perform Cat-Cow Spinal Mobility Flow and Thoracic Rotations slowly while breathing deeply through your nose.',
      whyItMattersForYou: `Flushes fresh synovial fluid across your spine, hips, and shoulders at age ${age} so morning stiffness melts away.`,
      linkedExerciseId: 'cat-cow',
    },
    {
      id: 'sched-3',
      timeOfDay: '08:30 AM',
      period: 'Morning',
      title: `Therapeutic Breakfast: ${breakfastDish.title}`,
      category: 'nutrition',
      description:
        'Eat slowly and mindfully, prioritizing protein and soluble fiber to power steady morning energy.',
      whyItMattersForYou: breakfastDish.med,
    },
    {
      id: 'sched-4',
      timeOfDay: '11:00 AM',
      period: 'Mid-Morning',
      title: 'Posture Micro-Break, Balance Check & Mid-Morning Hydration',
      category: 'mobility',
      description:
        'Stand up from your chair, drink a glass of water, perform 20 Standing Calf/Soleus Heel Raises or Single-Leg Balance, and enjoy your mid-morning fruit/seeds.',
      whyItMattersForYou:
        'Breaks sedentary insulin resistance, pumps lower-leg circulation, and sharpens ankle balance reflexes.',
      linkedExerciseId: 'single-leg-balance',
    },
    {
      id: 'sched-5',
      timeOfDay: '01:15 PM',
      period: 'Afternoon',
      title: `Fiber-First Longevity Lunch: ${lunchDish.title}`,
      category: 'nutrition',
      description:
        'Start with your raw crunchy greens/salad first, followed by your protein and complex whole grains.',
      whyItMattersForYou: lunchDish.med,
    },
    {
      id: 'sched-6',
      timeOfDay: '01:45 PM',
      period: 'Afternoon',
      title: '10-Minute Post-Lunch Glucose-Clearing Walk',
      category: 'exercise',
      description:
        'Take an easy 10-minute stroll indoors or outdoors right after lunch instead of sitting immediately.',
      whyItMattersForYou: hasSugarIssue
        ? 'Your contracting leg muscles pull glucose straight out of the bloodstream without needing extra insulin — critical for blood sugar control.'
        : 'Prevents post-lunch sluggishness, aids digestion, and keeps triglycerides & blood sugar youthful.',
      linkedExerciseId: 'post-meal-walk',
    },
    {
      id: 'sched-7',
      timeOfDay: '05:30 PM',
      period: 'Evening',
      title: `Age ${age} Strength, Mobility & Bone-Density Video Session`,
      category: 'exercise',
      description:
        'Open the Exercise Videos tab and complete your 20–25 minute guided strength, balance, and joint stability circuit.',
      whyItMattersForYou:
        'Resistance and weight-bearing movements preserve lean muscle mass, bone mineral density, and pain-free joint mechanics.',
      linkedExerciseId: exercises[1]?.catalogExerciseId || 'chair-sit-to-stand',
    },
    {
      id: 'sched-8',
      timeOfDay: '07:30 PM',
      period: 'Evening',
      title: `Early Light Dinner: ${dinnerDish.title} + Gentle Stroll`,
      category: 'nutrition',
      description:
        'Finish dinner at least 2.5 hours before sleep, followed by a calm 10-minute evening walk.',
      whyItMattersForYou: dinnerDish.med,
    },
    {
      id: 'sched-9',
      timeOfDay: '09:45 PM',
      period: 'Night',
      title: 'Screen-Off Vagus-Nerve Breathwork & Recovery Sleep',
      category: 'recovery',
      description:
        'Dim bright screens and practice 5 minutes of slow Diaphragmatic Breathing (4s nasal inhale, 6s slow exhale) before 7.5–8 hours of sleep.',
      whyItMattersForYou:
        'Lowers nighttime blood pressure and cortisol while maximizing overnight growth-hormone tissue & joint repair.',
      linkedExerciseId: 'diaphragmatic-breathing',
    },
  ];

  // 6. Prioritize vs Avoid Lists
  const foodsToPrioritize = [
    {
      food: 'Soluble-Fiber Champions (Oats, Lentils, Chickpeas, Flaxseeds, Okra, Psyllium)',
      reason: 'Binds bile acids to lower LDL cholesterol, feeds gut microbiome, and flattens blood glucose curves.',
    },
    {
      food: isVeg
        ? 'Walnuts, Chia Seeds, Tofu/Paneer & B12/D-Fortified Foods'
        : eatsFish
        ? 'Wild Fatty Fish (Salmon/Mackerel/Sardines), Walnuts & Extra-Virgin Olive Oil'
        : 'Lean Allowed Poultry/Meats, Walnuts, Flaxseeds & Extra-Virgin Olive Oil',
      reason: 'Supplies anti-inflammatory omega-3s and clean amino acids to protect heart arteries, joints, and muscle mass.',
    },
    {
      food: 'Dark Leafy Greens, Cruciferous Broccoli & Colorful Berries/Guava',
      reason: 'Packed with Vitamin K, magnesium, potassium, and Vitamin C for bone density and joint collagen.',
    },
    {
      food: 'UV-Exposed Mushrooms, Turmeric + Black Pepper & Probiotic Curd/Fermented Foods',
      reason: 'Natural ergocalciferol (Vit D2), curcumin joint protection, and gut-immune resilience.',
    },
  ];

  const foodsToLimitOrAvoid = [
    {
      food: 'Refined Sugars, Sweetened Beverages, Fruit Juices & White Flour (Maida)',
      reason: 'Triggers sharp insulin & triglyceride spikes and accelerates glycation (stiffening of joint tendons & arteries).',
    },
    {
      food: 'Deep-Fried Foods, Trans Fats (Vanaspati/Margarine) & Ultra-Processed Snacks',
      reason: 'Directly elevates small-dense LDL cholesterol and systemic joint inflammation.',
    },
    {
      food: 'Heavy Late-Night Meals Within 2 Hours of Bedtime',
      reason: 'Impairs overnight fasting glucose clearance, acid reflux, and deep restorative sleep.',
    },
    {
      food: hasBP
        ? 'Excess Table Salt, Pickles, Packaged Soups & Cured/Processed Foods'
        : 'Excess Sodium & Ultra-Processed Packaged Meals',
      reason: 'Raises arterial stiffness, fluid retention, and long-term cardiovascular strain.',
    },
  ];

  // 7. Sunlight, Vit D & Vit B12 Guidance
  const supplementAndSunlightGuidance = [
    {
      topic: 'Morning Sunlight & Vitamin D3 + K2 Strategy',
      advice:
        'Aim for 15–20 minutes of morning outdoor sunlight on forearms/lower legs before 10:00 AM. Because dietary Vitamin D alone rarely corrects a deficiency, check your 25(OH) Vitamin D blood level (optimal longevity range: 40–60 ng/mL) and discuss a daily or weekly Vitamin D3 (paired with K2 and magnesium) dose with your physician.',
      disclaimer: 'Consult your doctor for personalized D3 dosing based on your latest blood panel.',
    },
    {
      topic: 'Vitamin B12 Nerve, Energy & Balance Protection',
      advice: isVeg
        ? 'Because strict vegetarian diets contain virtually no plant-derived Vitamin B12, include B12-fortified foods daily and ask your physician about a methylcobalamin B12 supplement — healthy B12 levels protect peripheral nerves, memory, and balance as we age.'
        : 'Even for non-vegetarians, stomach acid and intrinsic factor decline after age 45, reducing B12 absorption from food. Track serum Vitamin B12 (aim >500 pg/mL) during annual bloodwork.',
      disclaimer: 'Always review supplement dosages with your healthcare provider.',
    },
  ];

  // 8. Long-Term Longevity Blueprint
  const longevityBlueprint: LongevityPillar[] = [
    {
      title: 'Protect Muscle Mass & Sit-to-Stand Power (Anti-Sarcopenia)',
      category: 'Mobility Preservation',
      actionableHabit:
        'Perform lower-body strength & balance drills at least 4–5 days/week and hit 1.0–1.2g of clean protein per kg of bodyweight spread across meals.',
      scientificRationale:
        'Adults lose 3–8% of muscle mass per decade after 30 unless stimulated; strong quads, glutes, and calves keep knees pain-free and prevent falls.',
      frequency: '4–5x Weekly',
    },
    {
      title: '10-Minute Post-Meal Movement Rule',
      category: 'Disease Prevention',
      actionableHabit:
        'Walk gently for 10 minutes after your two largest meals every day rather than sitting on the sofa or at a desk.',
      scientificRationale:
        'Clinical trials show 10-minute post-meal walks outperform a single 30-minute walk for lowering 24-hour blood sugar, HbA1c, and post-meal triglycerides.',
      frequency: 'Daily after meals',
    },
    {
      title: `Age ${age} Annual Longevity Lab Panel`,
      category: 'Biomarker & Screening',
      actionableHabit:
        'Track ApoB / Lipid Panel, HbA1c & Fasting Insulin, 25(OH) Vitamin D, Serum Vitamin B12, hs-CRP, Blood Pressure, and kidney/liver function every 6–12 months.',
      scientificRationale:
        'Catching subtle drifts in ApoB, HbA1c, or Vitamin D/B12 early lets nutrition and movement reverse trends years before disease develops.',
      frequency: 'Every 6–12 Months',
    },
    {
      title: 'Consistent 7.5-Hour Circadian Sleep Window',
      category: 'Sleep & Stress',
      actionableHabit:
        'Keep wake-up and bedtime within a 30-minute window daily, view outdoor light within 1 hour of waking, and wind down with nasal breathing.',
      scientificRationale:
        'A single night of short sleep (<6h) temporarily induces pre-diabetic insulin resistance and elevates hunger hormones the next day.',
      frequency: 'Nightly',
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    profileSnapshot: profile,
    ageStageHeadline,
    executiveSummary,
    keyMedicalAlerts,
    dailySchedule,
    exercises,
    meals,
    foodsToPrioritize,
    foodsToLimitOrAvoid,
    supplementAndSunlightGuidance,
    longevityBlueprint,
  };
}

export function evaluateLocalVoiceReply(params: {
  profile: UserProfile;
  evaluation: ScheduleTimeEvaluation;
  progress: DailyProgress;
  userVoiceReply?: string;
}): {
  spokenMessage: string;
  completedTaskIdsToMark: string[];
  waterGlassesToAdd: number;
} {
  const { profile, evaluation, progress, userVoiceReply } = params;
  const replyLower = (userVoiceReply || '').toLowerCase().trim();

  const completedTaskIdsToMark: string[] = [];
  let waterGlassesToAdd = 0;

  if (replyLower) {
    // Check if user mentioned drinking water e.g. "2 glasses of water", "drank water", "one glass of water"
    if (replyLower.includes('water') || replyLower.includes('hydrated') || replyLower.includes('glass')) {
      const numMatch = replyLower.match(/(\d+)\s*(?:glass|cup)/);
      if (numMatch) {
        waterGlassesToAdd = Math.min(8, parseInt(numMatch[1], 10));
      } else if (replyLower.includes('two ')) {
        waterGlassesToAdd = 2;
      } else if (replyLower.includes('three ')) {
        waterGlassesToAdd = 3;
      } else if (
        replyLower.includes('drank') ||
        replyLower.includes('had water') ||
        replyLower.includes('glass of water')
      ) {
        waterGlassesToAdd = 1;
      }
    }

    // Check if user said they completed/finished/did tasks
    const completionIntent =
      /\b(done|did|finished|completed|ate|had|walked|stretched|checked)\b/i.test(replyLower);

    if (completionIntent) {
      if (replyLower.includes('all') || replyLower.includes('everything')) {
        for (const ev of [...evaluation.overdueItems, ...evaluation.dueNowItems]) {
          completedTaskIdsToMark.push(ev.item.id);
        }
      } else {
        for (const ev of evaluation.evaluatedItems) {
          if (ev.status === 'completed') continue;
          const titleWords = ev.item.title
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter((w) => w.length >= 4);
          const matchedKeyword = titleWords.some((w) => replyLower.includes(w));
          const matchedMealOrType =
            (replyLower.includes('breakfast') && ev.item.title.toLowerCase().includes('breakfast')) ||
            (replyLower.includes('lunch') && ev.item.title.toLowerCase().includes('lunch')) ||
            (replyLower.includes('dinner') && ev.item.title.toLowerCase().includes('dinner')) ||
            (replyLower.includes('sunlight') && ev.item.title.toLowerCase().includes('sunlight')) ||
            (replyLower.includes('walk') && ev.item.title.toLowerCase().includes('walk')) ||
            (replyLower.includes('stretch') && ev.item.category === 'mobility') ||
            (replyLower.includes('mobility') && ev.item.category === 'mobility') ||
            (replyLower.includes('workout') && ev.item.category === 'exercise') ||
            (replyLower.includes('exercise') && ev.item.category === 'exercise');

          if (matchedKeyword || matchedMealOrType) {
            completedTaskIdsToMark.push(ev.item.id);
          }
        }
      }
    }
  }

  // Re-compute remaining due/overdue excluding newly marked tasks
  const remainingDueNow = evaluation.dueNowItems.filter(
    (x) => !completedTaskIdsToMark.includes(x.item.id)
  );
  const remainingOverdue = evaluation.overdueItems.filter(
    (x) => !completedTaskIdsToMark.includes(x.item.id)
  );

  const speechParts: string[] = [];

  if (completedTaskIdsToMark.length > 0 || waterGlassesToAdd > 0) {
    const praises: string[] = [];
    if (completedTaskIdsToMark.length > 0) {
      praises.push(
        `checked off ${completedTaskIdsToMark.length} task${
          completedTaskIdsToMark.length > 1 ? 's' : ''
        }`
      );
    }
    if (waterGlassesToAdd > 0) {
      praises.push(
        `logged ${waterGlassesToAdd} glass${waterGlassesToAdd > 1 ? 'es' : ''} of water`
      );
    }
    speechParts.push(`Awesome job, ${profile.name}! I have ${praises.join(' and ')} for you.`);
  } else {
    speechParts.push(
      `Hello ${profile.name}, it is ${evaluation.currentTimeLabel} this ${evaluation.greetingPeriod.toLowerCase()}.`
    );
  }

  if (remainingDueNow.length > 0) {
    const cur = remainingDueNow[0].item;
    speechParts.push(
      `Right now at ${cur.timeOfDay}, your active focus is ${cur.title}. ${cur.whyItMattersForYou}`
    );
  } else if (remainingOverdue.length > 0) {
    const latestOverdue = remainingOverdue[remainingOverdue.length - 1].item;
    speechParts.push(
      `Looking at today's schedule up to ${evaluation.currentTimeLabel}, you still have ${remainingOverdue.length} earlier task${
        remainingOverdue.length > 1 ? 's' : ''
      } pending, including ${latestOverdue.title} from ${latestOverdue.timeOfDay}. Try to complete it now or tell me if you already finished it!`
    );
  } else if (evaluation.upcomingNext) {
    speechParts.push(
      `You are completely caught up on every task assigned up to ${evaluation.currentTimeLabel}! Your next scheduled item is ${evaluation.upcomingNext.item.title} at ${evaluation.upcomingNext.item.timeOfDay}.`
    );
  } else {
    speechParts.push(
      `Incredible work today — you have completed your entire daily longevity schedule!`
    );
  }

  const updatedWater = progress.waterGlasses + waterGlassesToAdd;
  if (updatedWater < evaluation.expectedWaterByNow) {
    speechParts.push(
      `Don't forget to sip a glass of water too — you are at ${updatedWater} out of ${evaluation.expectedWaterByNow} glasses expected by ${evaluation.currentTimeLabel}.`
    );
  }

  return {
    spokenMessage: speechParts.join(' '),
    completedTaskIdsToMark,
    waterGlassesToAdd,
  };
}

export function buildLocalCoachQaReply(profile: UserProfile, question: string): string {
  const q = question.toLowerCase();
  const isVeg = profile.dietCategory === 'vegetarian';

  if (q.includes('lab') || q.includes('test') || q.includes('blood') || q.includes('screen')) {
    return `Here are the high-priority preventive blood tests to review annually with your physician at age ${profile.age}:\n\n• Lipid & Arterial Health: Full Lipid Panel + ApoB and Lipoprotein(a)\n• Blood Sugar & Metabolism: HbA1c, Fasting Glucose, and Fasting Insulin\n• Key Deficiencies: 25-OH Vitamin D (aim 40–60 ng/mL) and Serum Vitamin B12 + Homocysteine\n• Systemic Inflammation & Organs: hs-CRP, Complete Blood Count, Kidney (eGFR) & Liver function, plus regular Blood Pressure checks.`;
  }

  if (q.includes('morning') || q.includes('stiff') || q.includes('joint') || q.includes('knee') || q.includes('back')) {
    return `Here is a gentle 5-minute joint-lubrication sequence tailored for age ${profile.age}:\n\n• Minute 1: Drink a glass of warm water right out of bed to rehydrate spinal discs.\n• Minutes 2–3: Cat-Cow Spinal Flow (8–10 slow breath cycles — watch the video in the Exercise Videos tab).\n• Minute 4: Open-Book Thoracic Rotations + Gentle Shoulder Rolls.\n• Minute 5: 10 slow Chair Sit-to-Stands or Wall Ankle Mobility rocks to wake up knees and ankles without impact.`;
  }

  if (q.includes('snack') || q.includes('eat') || q.includes('food') || q.includes('hungry')) {
    const eggNote =
      profile.eggPreference !== 'no-eggs'
        ? '\n• Boiled Egg Whites with black pepper, turmeric & cucumber slices (pure lean protein, zero cholesterol).'
        : '';
    return `Here are 3 longevity snacks strictly matching your ${
      isVeg ? 'Vegetarian' : 'Non-Vegetarian'
    } profile and medical priorities:\n\n• Crunchy Roasted Chickpeas (Chana) or Steamed Edamame + warm ginger-turmeric tea (high soluble fiber & joint-soothing antioxidants).\n• 5 Soaked Almonds + 2 Walnuts + 1 low-GI Guava or Green Apple (protects LDL cholesterol and keeps blood sugar steady).${eggNote}`;
  }

  return `At age ${profile.age}, the three highest-impact habits for staying disease-free and mobile are:\n\n• Never skip your 10-minute post-meal gentle walks (clears blood glucose and triglycerides effortlessly).\n• Practice lower-body strength & single-leg balance 4–5 times per week using the guided demos in your Exercise Videos tab.\n• Keep every meal rich in soluble fiber and clean ${
    isVeg ? 'plant & dairy' : 'lean'
  } protein while getting 15 minutes of morning outdoor daylight. (Always consult your doctor before adjusting medications or treating acute pain.)`;
}
