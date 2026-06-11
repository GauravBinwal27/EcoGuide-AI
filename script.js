/**
 * EcoGuide AI — Prompt Wars Competition Build
 * Modular carbon engine, smart assistant, eco score, and dashboard
 */

(function () {
  'use strict';

  /* ==========================================================================
     Constants
     ========================================================================== */

  const EMISSION_FACTORS = {
    car: 0.21,
    bus: 0.089,
    train: 0.041,
    flight: 0.255,
    electricity: 0.475,
    acPerHour: 1.2,
    foodWaste: 2.5,
    diet: {
      vegetarian: 2.89,
      eggetarian: 3.81,
      mixed: 4.66,
      'non-vegetarian': 5.63
    }
  };

  const BENCHMARKS = {
    monthlyLow: 150,
    monthlyHigh: 600,
    treeAbsorptionYear: 21
  };

  const STORAGE_KEYS = {
    theme: 'ecoguide-theme',
    assessment: 'ecoguide-assessment',
    results: 'ecoguide-results',
    challenge: 'ecoguide-challenge'
  };

  const CATEGORY_LABELS = {
    transportation: 'Transportation',
    homeEnergy: 'Home Energy',
    food: 'Food & Lifestyle'
  };

  const CATEGORY_COLORS = {
    transportation: '#0d9488',
    homeEnergy: '#0284c7',
    food: '#059669'
  };

  const ECO_RATINGS = [
    { min: 90, label: 'Eco Champion', class: 'rating-champion' },
    { min: 75, label: 'Green Guardian', class: 'rating-guardian' },
    { min: 50, label: 'Eco Explorer', class: 'rating-explorer' },
    { min: 0, label: 'Needs Improvement', class: 'rating-improve' }
  ];

  const WEEKS_PER_MONTH = 52 / 12;
  const SCORE_CIRCLE_RADIUS = 52;
  const SCORE_CIRCUMFERENCE = 2 * Math.PI * SCORE_CIRCLE_RADIUS;

  /* ==========================================================================
     Utilities
     ========================================================================== */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => ctx.querySelectorAll(sel);

  function round(num, decimals = 1) {
    const factor = Math.pow(10, decimals);
    return Math.round(num * factor) / factor;
  }

  function safeParse(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /* ==========================================================================
     Carbon Calculation Engine
     ========================================================================== */

  const CarbonEngine = {
    calcTransportation(data) {
      const car = data.carKm * EMISSION_FACTORS.car * WEEKS_PER_MONTH;
      const bus = data.busKm * EMISSION_FACTORS.bus * WEEKS_PER_MONTH;
      const train = data.trainKm * EMISSION_FACTORS.train * WEEKS_PER_MONTH;
      const flight = data.flightKm * EMISSION_FACTORS.flight;
      return round(car + bus + train + flight);
    },

    calcHomeEnergy(data) {
      const renewableFactor = 1 - clamp(data.renewable, 0, 100) / 100;
      const baseElectricity = data.electricity * EMISSION_FACTORS.electricity * renewableFactor;
      const acExtraKwh = data.acHours * EMISSION_FACTORS.acPerHour * 30;
      const acEmissions = acExtraKwh * EMISSION_FACTORS.electricity * renewableFactor;
      return round(baseElectricity + acEmissions);
    },

    calcFood(data) {
      const dietKey = EMISSION_FACTORS.diet[data.diet] ? data.diet : 'mixed';
      const dietMonthly = EMISSION_FACTORS.diet[dietKey] * 30;
      const wasteMonthly = data.foodWaste * EMISSION_FACTORS.foodWaste * WEEKS_PER_MONTH;
      return round(dietMonthly + wasteMonthly);
    },

    getHighestCategory(breakdown, total) {
      const entries = Object.entries(breakdown);
      const [maxKey, maxVal] = entries.reduce(
        (best, current) => (current[1] > best[1] ? current : best),
        entries[0]
      );

      return {
        key: maxKey,
        label: CATEGORY_LABELS[maxKey],
        value: maxVal,
        percent: total > 0 ? Math.round((maxVal / total) * 100) : 0
      };
    },

    calculateEcoScore(monthlyTotal) {
      if (monthlyTotal <= BENCHMARKS.monthlyLow) return 100;
      if (monthlyTotal >= BENCHMARKS.monthlyHigh) {
        return clamp(Math.round(50 - (monthlyTotal - BENCHMARKS.monthlyHigh) / 20), 10, 49);
      }
      const range = BENCHMARKS.monthlyHigh - BENCHMARKS.monthlyLow;
      const position = (monthlyTotal - BENCHMARKS.monthlyLow) / range;
      return Math.round(100 - position * 50);
    },

    getEcoRating(score) {
      return ECO_RATINGS.find((r) => score >= r.min) || ECO_RATINGS[ECO_RATINGS.length - 1];
    },

    calculate(data) {
      const breakdown = {
        transportation: this.calcTransportation(data),
        homeEnergy: this.calcHomeEnergy(data),
        food: this.calcFood(data)
      };

      const totalMonthly = round(
        breakdown.transportation + breakdown.homeEnergy + breakdown.food
      );
      const totalYearly = round(totalMonthly * 12);
      const highest = this.getHighestCategory(breakdown, totalMonthly);
      const ecoScore = this.calculateEcoScore(totalMonthly);
      const rating = this.getEcoRating(ecoScore);
      const trees = Math.ceil(totalYearly / BENCHMARKS.treeAbsorptionYear);

      return {
        breakdown,
        totalMonthly,
        totalYearly,
        highest,
        ecoScore,
        rating,
        trees,
        assessment: data
      };
    }
  };

  /* ==========================================================================
     Smart Recommendation Engine
     ========================================================================== */

  const RecommendationEngine = {
    generate(results) {
      const { breakdown, totalMonthly, highest, assessment: data } = results;
      const messages = [];
      const pct = highest.percent;

      if (highest.key === 'transportation') {
        messages.push(...this.transportTips(data, breakdown, pct));
      } else if (highest.key === 'homeEnergy') {
        messages.push(...this.energyTips(data, breakdown, pct));
      } else if (highest.key === 'food') {
        messages.push(...this.foodTips(data, breakdown, pct));
      }

      const secondary = this.secondaryTip(breakdown, highest.key);
      if (secondary) messages.push(secondary);

      messages.push(
        `Your total annual footprint is <strong>${results.totalYearly} kg CO₂</strong> ` +
        `(<strong>${totalMonthly} kg</strong> monthly). Focus on your highest-impact category first.`
      );

      return messages;
    },

    transportTips(data, breakdown, pct) {
      const tips = [];
      const reduction = Math.round(pct * 0.15);

      tips.push(
        `<strong>Transportation</strong> contributes <strong>${pct}%</strong> of your footprint. ` +
        `Replacing two weekly car trips with public transport could reduce emissions by ~<strong>${reduction}%</strong>.`
      );

      if (data.carKm > 30) {
        tips.push(
          `Try <strong>carpooling</strong> twice a week — sharing your <strong>${data.carKm} km</strong> ` +
          `weekly drive could cut car emissions by up to 50%.`
        );
      }

      if (data.carKm > 50 && data.busKm < 25) {
        const saved = round(data.carKm * EMISSION_FACTORS.car / 7);
        tips.push(
          `You drive heavily but rarely use the bus. One <strong>car-free day</strong> per week ` +
          `could save ~<strong>${saved} kg CO₂</strong> monthly.`
        );
      }

      if (data.carKm > 0 && data.carKm < 80) {
        tips.push(
          `For trips under 5 km, <strong>cycling or walking</strong> eliminates tailpipe emissions entirely ` +
          `and improves personal health.`
        );
      }

      if (data.trainKm < 10 && data.flightKm > 100) {
        tips.push(
          `Your flights add <strong>${round(data.flightKm * EMISSION_FACTORS.flight)} kg CO₂</strong> monthly. ` +
          `Replace short-haul flights under 500 km with <strong>train travel</strong> where possible.`
        );
      }

      if (data.flightKm > 500) {
        tips.push(
          `Bundle meetings and choose direct routes to reduce high-altitude flight emissions — ` +
          `the most carbon-intensive travel mode.`
        );
      }

      return tips;
    },

    energyTips(data, breakdown, pct) {
      const tips = [];
      const reduction = Math.round(pct * 0.08);

      tips.push(
        `<strong>Home energy</strong> contributes <strong>${pct}%</strong> of your footprint. ` +
        `Reducing AC usage by one hour daily may lower emissions by ~<strong>${reduction}%</strong>.`
      );

      if (data.acHours > 3) {
        tips.push(
          `Your AC runs <strong>${data.acHours} hours/day</strong>. Raise the thermostat 2°C, ` +
          `use ceiling fans, and seal windows to improve <strong>energy efficiency</strong>.`
        );
      }

      if (data.renewable < 30) {
        tips.push(
          `Only <strong>${data.renewable}%</strong> of your energy is renewable. ` +
          `Switching to a green tariff could cut home emissions by up to 40%.`
        );
      }

      if (data.electricity > 250) {
        tips.push(
          `At <strong>${data.electricity} kWh/month</strong>, consider LED lighting, ` +
          `smart power strips, and Energy Star appliances to reduce baseline consumption.`
        );
      }

      if (data.acHours < 2 && data.electricity > 150) {
        tips.push(
          `Standby power and always-on devices may be driving usage. Unplug chargers and electronics ` +
          `when not in use to trim hidden consumption.`
        );
      }

      return tips;
    },

    foodTips(data, breakdown, pct) {
      const tips = [];

      tips.push(
        `<strong>Dietary choices</strong> contribute <strong>${pct}%</strong> of your footprint. ` +
        `Adding one extra <strong>plant-based day</strong> each week meaningfully lowers food emissions.`
      );

      if (data.diet === 'non-vegetarian') {
        tips.push(
          `Shifting from non-vegetarian to a mixed diet saves ~<strong>1 kg CO₂/day</strong> — ` +
          `roughly <strong>30 kg CO₂</strong> monthly.`
        );
      }

      if (data.diet === 'eggetarian' || data.diet === 'mixed') {
        tips.push(
          `Try two fully <strong>plant-based meals</strong> this week. Legumes and seasonal vegetables ` +
          `offer high nutrition with a lower carbon cost.`
        );
      }

      if (data.foodWaste > 1.5) {
        const saved = round(data.foodWaste * EMISSION_FACTORS.foodWaste * WEEKS_PER_MONTH);
        tips.push(
          `You waste ~<strong>${data.foodWaste} kg</strong> of food weekly. Meal planning, ` +
          `proper storage, and smaller portions could save ~<strong>${saved} kg CO₂</strong> monthly.`
        );
      }

      if (data.foodWaste <= 1) {
        tips.push(
          `Your food waste is already low — keep it up! Composting any remaining scraps ` +
          `further reduces methane from landfills.`
        );
      }

      return tips;
    },

    secondaryTip(breakdown, primaryKey) {
      const sorted = Object.entries(breakdown)
        .filter(([key]) => key !== primaryKey)
        .sort((a, b) => b[1] - a[1]);

      if (!sorted.length || sorted[0][1] < 20) return null;

      const [key] = sorted[0];
      const tips = {
        transportation: 'Consider carpooling or cycling for short trips under 5 km.',
        homeEnergy: 'Switch to LED bulbs and unplug idle devices to trim standby power use.',
        food: 'Buy local, seasonal produce to reduce supply-chain emissions.'
      };

      return `Secondary focus: <strong>${CATEGORY_LABELS[key]}</strong> — ${tips[key]}`;
    }
  };

  /* ==========================================================================
     Weekly Challenge System
     ========================================================================== */

  const ChallengeEngine = {
    generate(results) {
      const { highest, breakdown, assessment: data } = results;
      const generators = {
        transportation: () => this.transportChallenge(data, breakdown),
        homeEnergy: () => this.energyChallenge(data, breakdown),
        food: () => this.foodChallenge(data, breakdown)
      };

      const generator = generators[highest.key] || generators.transportation;
      return generator();
    },

    transportChallenge(data, breakdown) {
      if (data.carKm < 10) {
        return {
          title: 'Active Commute Challenge',
          description: 'Walk or cycle for all trips under 2 km this week.',
          savingsKg: round(breakdown.transportation * 0.08)
        };
      }

      if (data.carKm > 80 && data.busKm < 20) {
        return {
          title: 'Transit Swap Challenge',
          description: 'Replace two car commutes with bus or train rides this week.',
          savingsKg: round(breakdown.transportation * 0.15)
        };
      }

      if (data.carKm > 40) {
        return {
          title: 'Carpool Challenge',
          description: 'Carpool at least one round trip this week instead of driving solo.',
          savingsKg: round(breakdown.transportation * 0.1)
        };
      }

      return {
        title: 'Public Transport Challenge',
        description: 'Use public transport at least once this week instead of driving.',
        savingsKg: round(breakdown.transportation * 0.12)
      };
    },

    energyChallenge(data, breakdown) {
      if (data.acHours >= 2) {
        return {
          title: 'Cool Down Challenge',
          description: 'Reduce AC usage by 30 minutes daily for the next 7 days.',
          savingsKg: round(breakdown.homeEnergy * 0.06)
        };
      }

      if (data.renewable < 20) {
        return {
          title: 'Green Power Challenge',
          description: 'Research and request a renewable energy plan from your utility provider this week.',
          savingsKg: round(breakdown.homeEnergy * 0.08)
        };
      }

      return {
        title: 'Energy Saver Challenge',
        description: 'Unplug standby devices and switch off lights when leaving rooms all week.',
        savingsKg: round(breakdown.homeEnergy * 0.05)
      };
    },

    foodChallenge(data, breakdown) {
      if (data.foodWaste > 2) {
        return {
          title: 'Zero Waste Challenge',
          description: 'Plan meals for the week and reduce food waste by at least 30%.',
          savingsKg: round(breakdown.food * 0.12)
        };
      }

      if (data.diet === 'non-vegetarian' || data.diet === 'mixed') {
        return {
          title: 'Plant Power Challenge',
          description: 'Have two fully plant-based meals this week.',
          savingsKg: round(breakdown.food * 0.1)
        };
      }

      return {
        title: 'Local Harvest Challenge',
        description: 'Buy only local, seasonal produce for all groceries this week.',
        savingsKg: round(breakdown.food * 0.06)
      };
    }
  };

  /* ==========================================================================
     Storage
     ========================================================================== */

  const Storage = {
    saveTheme(theme) {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    },

    saveAssessment(data) {
      localStorage.setItem(STORAGE_KEYS.assessment, JSON.stringify(data));
    },

    saveResults(results) {
      localStorage.setItem(STORAGE_KEYS.results, JSON.stringify({
        breakdown: results.breakdown,
        totalMonthly: results.totalMonthly,
        totalYearly: results.totalYearly,
        highest: results.highest,
        ecoScore: results.ecoScore,
        rating: results.rating,
        trees: results.trees,
        recommendations: results.recommendations,
        challenge: results.challenge
      }));
    },

    saveChallenge(challenge, completed) {
      localStorage.setItem(STORAGE_KEYS.challenge, JSON.stringify({
        title: challenge.title,
        description: challenge.description,
        savingsKg: challenge.savingsKg,
        completed: Boolean(completed)
      }));
    },

    loadAssessment() {
      return safeParse(STORAGE_KEYS.assessment);
    },

    loadResults() {
      return safeParse(STORAGE_KEYS.results);
    },

    loadChallenge() {
      return safeParse(STORAGE_KEYS.challenge, {});
    },

    loadTheme() {
      return localStorage.getItem(STORAGE_KEYS.theme);
    }
  };

  /* ==========================================================================
     Dashboard Renderer
     ========================================================================== */

  const Dashboard = {
    chart: null,

    show() {
      $('#dashboard-empty')?.classList.add('hidden');
      $('#dashboard-content')?.classList.remove('hidden');
    },

    render(results) {
      if (!results) return;
      this.show();
      this.renderSummary(results);
      this.renderEcoScore(results);
      this.renderChart(results.breakdown);
      this.renderLegend(results.breakdown, results.totalMonthly);
      this.renderAssistant(results.recommendations);
      this.renderChallenge(results.challenge);
    },

    renderSummary({ totalYearly, totalMonthly, highest, trees }) {
      const yearlyEl = $('#total-yearly');
      const monthlyEl = $('#total-monthly');
      const sourceEl = $('#highest-source');
      const percentEl = $('#highest-percent');
      const treesEl = $('#trees-count');

      if (yearlyEl) yearlyEl.textContent = `${totalYearly} kg`;
      if (monthlyEl) monthlyEl.textContent = `${totalMonthly} kg monthly`;
      if (sourceEl) sourceEl.textContent = highest.label;
      if (percentEl) percentEl.textContent = `${highest.percent}% of total emissions`;
      if (treesEl) treesEl.textContent = String(trees);
    },

    renderEcoScore({ ecoScore, rating }) {
      const valueEl = $('#eco-score-value');
      const ratingEl = $('#eco-rating');
      const circleEl = $('#score-circle');
      const barEl = $('#eco-score-bar');
      const barFillEl = $('#eco-score-bar-fill');

      if (valueEl) valueEl.textContent = String(ecoScore);
      if (ratingEl) {
        ratingEl.textContent = rating.label;
        ratingEl.className = `eco-rating ${rating.class}`;
      }

      if (circleEl) {
        const offset = SCORE_CIRCUMFERENCE - (ecoScore / 100) * SCORE_CIRCUMFERENCE;
        circleEl.style.strokeDasharray = String(SCORE_CIRCUMFERENCE);
        circleEl.style.strokeDashoffset = String(offset);
      }

      if (barFillEl) barFillEl.style.width = `${ecoScore}%`;
      if (barEl) {
        barEl.setAttribute('aria-valuenow', String(ecoScore));
        barEl.setAttribute('aria-valuetext', `${ecoScore} out of 100, ${rating.label}`);
      }
    },

    renderChart(breakdown) {
      const canvas = $('#emissions-chart');
      if (!canvas || typeof Chart === 'undefined') return;

      const labels = Object.keys(breakdown).map((k) => CATEGORY_LABELS[k]);
      const values = Object.values(breakdown);
      const colors = Object.keys(breakdown).map((k) => CATEGORY_COLORS[k]);

      if (this.chart) {
        this.chart.data.labels = labels;
        this.chart.data.datasets[0].data = values;
        this.chart.update();
        return;
      }

      this.chart = new Chart(canvas, {
        type: 'pie',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: document.documentElement.getAttribute('data-theme') === 'dark' ? '#1e293b' : '#ffffff',
            hoverOffset: 10
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => ` ${ctx.label}: ${ctx.parsed} kg CO₂/month`
              }
            }
          }
        }
      });
    },

    updateChartTheme() {
      if (!this.chart) return;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      this.chart.data.datasets[0].borderColor = isDark ? '#1e293b' : '#ffffff';
      this.chart.update();
    },

    renderLegend(breakdown, total) {
      const legendEl = $('#breakdown-legend');
      if (!legendEl) return;

      legendEl.innerHTML = '';
      Object.entries(breakdown).forEach(([key, value]) => {
        const percent = total > 0 ? Math.round((value / total) * 100) : 0;
        const li = document.createElement('li');
        li.innerHTML =
          `<span class="legend-dot" style="background:${CATEGORY_COLORS[key]}"></span>` +
          `${CATEGORY_LABELS[key]}: ${value} kg (${percent}%)`;
        legendEl.appendChild(li);
      });
    },

    renderAssistant(messages) {
      const container = $('#assistant-messages');
      if (!container) return;

      container.innerHTML = '';
      (messages || []).forEach((msg) => {
        const div = document.createElement('div');
        div.className = 'assistant-message';
        div.innerHTML = msg;
        container.appendChild(div);
      });
    },

    renderChallenge(challenge) {
      const titleEl = $('#challenge-title');
      const textEl = $('#challenge-text');
      const savingsEl = $('#challenge-savings');
      const checkbox = $('#challenge-checkbox');
      const progressBar = $('#challenge-progress-bar');
      const progressFill = $('#challenge-progress-fill');

      if (titleEl) titleEl.textContent = challenge.title;
      if (textEl) textEl.textContent = challenge.description;
      if (savingsEl) savingsEl.textContent = `~${challenge.savingsKg} kg CO₂ / month`;

      const saved = Storage.loadChallenge();
      const isSameChallenge = saved.title === challenge.title && saved.description === challenge.description;
      const completed = isSameChallenge && saved.completed;

      if (checkbox) checkbox.checked = completed;

      const progress = completed ? 100 : 0;
      if (progressFill) progressFill.style.width = `${progress}%`;
      if (progressBar) progressBar.setAttribute('aria-valuenow', String(progress));

      Storage.saveChallenge(challenge, completed);
    }
  };

  /* ==========================================================================
     Application Controller
     ========================================================================== */

  const App = {
    init() {
      this.injectScoreGradient();
      this.initTheme();
      this.initNavigation();
      this.initForm();
      this.initChallengeProgress();
      this.loadSavedData();
    },

    injectScoreGradient() {
      const circle = $('#score-circle');
      const svg = circle?.closest('svg');
      if (!svg || svg.querySelector('#scoreGradient')) return;

      const ns = 'http://www.w3.org/2000/svg';
      const defs = document.createElementNS(ns, 'defs');
      const gradient = document.createElementNS(ns, 'linearGradient');
      gradient.setAttribute('id', 'scoreGradient');
      gradient.setAttribute('x1', '0%');
      gradient.setAttribute('y1', '0%');
      gradient.setAttribute('x2', '100%');
      gradient.setAttribute('y2', '0%');

      [['0%', '#0d9488'], ['100%', '#0284c7']].forEach(([offset, color]) => {
        const stop = document.createElementNS(ns, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', color);
        gradient.appendChild(stop);
      });

      defs.appendChild(gradient);
      svg.insertBefore(defs, svg.firstChild);
    },

    initTheme() {
      const saved = Storage.loadTheme();
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const theme = saved || (prefersDark ? 'dark' : 'light');
      this.setTheme(theme);

      $('#theme-toggle')?.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        this.setTheme(next);
        Storage.saveTheme(next);
      });
    },

    setTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      const toggle = $('#theme-toggle');
      if (toggle) {
        toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      }
      Dashboard.updateChartTheme();
    },

    initNavigation() {
      const navToggle = $('.nav-toggle');
      const navMenu = $('#nav-menu');

      navToggle?.addEventListener('click', () => {
        const expanded = navToggle.getAttribute('aria-expanded') === 'true';
        navToggle.setAttribute('aria-expanded', String(!expanded));
        navMenu?.classList.toggle('is-open', !expanded);
      });

      $$('.nav-link').forEach((link) => {
        link.addEventListener('click', () => {
          navToggle?.setAttribute('aria-expanded', 'false');
          navMenu?.classList.remove('is-open');
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu?.classList.contains('is-open')) {
          navToggle?.setAttribute('aria-expanded', 'false');
          navMenu.classList.remove('is-open');
          navToggle?.focus();
        }
      });
    },

    initForm() {
      const form = $('#assessment-form');
      const renewableInput = $('#renewable');
      const renewableOutput = $('#renewable-value');

      renewableInput?.addEventListener('input', () => {
        if (renewableOutput) renewableOutput.textContent = `${renewableInput.value}%`;
      });

      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = this.collectFormData();
        if (!this.validateFormData(data)) return;

        const results = CarbonEngine.calculate(data);
        results.recommendations = RecommendationEngine.generate(results);
        results.challenge = ChallengeEngine.generate(results);

        Storage.saveAssessment(data);
        Storage.saveResults(results);
        Dashboard.render(results);

        $('#dashboard')?.scrollIntoView({ behavior: 'smooth' });
      });

      form?.addEventListener('reset', () => {
        setTimeout(() => {
          if (renewableOutput) renewableOutput.textContent = '0%';
        }, 0);
      });
    },

    collectFormData() {
      const form = $('#assessment-form');
      if (!form) return {};

      const fd = new FormData(form);
      return {
        carKm: Math.max(0, parseFloat(fd.get('carKm')) || 0),
        busKm: Math.max(0, parseFloat(fd.get('busKm')) || 0),
        trainKm: Math.max(0, parseFloat(fd.get('trainKm')) || 0),
        flightKm: Math.max(0, parseFloat(fd.get('flightKm')) || 0),
        electricity: Math.max(0, parseFloat(fd.get('electricity')) || 0),
        acHours: clamp(parseFloat(fd.get('acHours')) || 0, 0, 24),
        renewable: clamp(parseFloat(fd.get('renewable')) || 0, 0, 100),
        diet: fd.get('diet') || 'mixed',
        foodWaste: Math.max(0, parseFloat(fd.get('foodWaste')) || 0)
      };
    },

    validateFormData(data) {
      const electricityInput = $('#electricity');
      if (data.electricity <= 0 && electricityInput) {
        electricityInput.focus();
        electricityInput.setCustomValidity('Please enter your monthly electricity usage.');
        electricityInput.reportValidity();
        return false;
      }
      if (electricityInput) electricityInput.setCustomValidity('');
      return true;
    },

    populateForm(data) {
      const form = $('#assessment-form');
      if (!form || !data) return;

      const fields = {
        'car-km': data.carKm,
        'bus-km': data.busKm,
        'train-km': data.trainKm,
        'flight-km': data.flightKm,
        electricity: data.electricity,
        'ac-hours': data.acHours,
        'food-waste': data.foodWaste
      };

      Object.entries(fields).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) el.value = value;
      });

      const renewableInput = $('#renewable');
      const renewableOutput = $('#renewable-value');
      if (renewableInput) {
        renewableInput.value = data.renewable;
        if (renewableOutput) renewableOutput.textContent = `${data.renewable}%`;
      }

      const dietRadio = form.querySelector(`input[name="diet"][value="${data.diet}"]`);
      if (dietRadio) dietRadio.checked = true;
    },

    initChallengeProgress() {
      $('#challenge-checkbox')?.addEventListener('change', (e) => {
        const completed = e.target.checked;
        const progress = completed ? 100 : 0;

        const fill = $('#challenge-progress-fill');
        const bar = $('#challenge-progress-bar');
        if (fill) fill.style.width = `${progress}%`;
        if (bar) bar.setAttribute('aria-valuenow', String(progress));

        const saved = Storage.loadChallenge();
        saved.completed = completed;
        localStorage.setItem(STORAGE_KEYS.challenge, JSON.stringify(saved));
      });
    },

    loadSavedData() {
      const assessment = Storage.loadAssessment();
      if (assessment) this.populateForm(assessment);

      if (assessment) {
        const results = CarbonEngine.calculate(assessment);
        results.recommendations = RecommendationEngine.generate(results);
        results.challenge = ChallengeEngine.generate(results);
        Dashboard.render(results);
        return;
      }

      const cached = Storage.loadResults();
      if (cached) {
        Dashboard.render({ ...cached, assessment });
      }
    }
  };

  /* ==========================================================================
     Boot
     ========================================================================== */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
  } else {
    App.init();
  }
})();
