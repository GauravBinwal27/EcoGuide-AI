# EcoGuide AI

**Smart Carbon Footprint Awareness Platform — Prompt Wars Submission**

EcoGuide AI is a production-ready sustainability assistant that goes beyond simple calculators. It analyzes lifestyle data, computes annual carbon emissions across three impact categories, generates context-aware recommendations, scores environmental performance, and motivates users with personalized weekly challenges.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat&logo=chartdotjs&logoColor=white)

---

## Project Overview

EcoGuide AI transforms raw lifestyle inputs into actionable sustainability intelligence. Users complete a short assessment covering transportation, home energy, and food habits. The platform then:

1. Calculates total **annual** carbon footprint with category breakdown
2. Assigns an **Eco Score** (0–100) with a visual progress bar and rating badge
3. Delivers **smart recommendations** tailored to the user's highest emission source
4. Generates a **weekly sustainability challenge** with estimated CO₂ savings
5. Visualizes everything on an interactive **Chart.js dashboard**

The application runs entirely in the browser with no build step, backend, or package installation required.

---

## Chosen Challenge Vertical

**Climate Tech / Environmental Sustainability**

Carbon footprint awareness is critical, yet most tools stop at displaying a number. EcoGuide AI addresses this gap by acting as a **decision-making partner** — analyzing habits, prioritizing high-impact changes, and presenting clear, personalized next steps that users can act on immediately.

---

## Features

| Feature | Description |
|---------|-------------|
| **Landing Page** | Climate-tech hero, smooth scrolling, responsive navbar, dark mode |
| **Carbon Assessment** | Transportation, home energy, food & lifestyle inputs |
| **Calculation Engine** | Annual/monthly CO₂ with per-category breakdown |
| **Dashboard Activation** | Placeholder hidden on calculate; real data displayed instantly |
| **Eco Score System** | 0–100 score with ring, progress bar, and rating badge |
| **Smart Assistant** | Context-aware recommendations based on highest emission category |
| **Weekly Challenge** | Personalized title, description, and estimated CO₂ savings |
| **Chart.js Pie Chart** | Interactive emission breakdown visualization |
| **localStorage** | Persists assessment, results, eco score, challenge, and theme |
| **Accessibility** | Semantic HTML, ARIA, keyboard navigation, color contrast |

---

## Carbon Calculation Logic

All emissions are computed in **kg CO₂** using standardized emission factors.

### Transportation (monthly)

| Mode | Formula | Factor |
|------|---------|--------|
| Car | `km/week × 0.21 × (52/12)` | 0.21 kg CO₂/km |
| Bus | `km/week × 0.089 × (52/12)` | 0.089 kg CO₂/passenger-km |
| Train | `km/week × 0.041 × (52/12)` | 0.041 kg CO₂/passenger-km |
| Flight | `km/month × 0.255` | 0.255 kg CO₂/passenger-km |

### Home Energy (monthly)

```
renewableFactor = 1 − (renewable% / 100)
baseElectricity = kWh × 0.475 × renewableFactor
acEmissions     = (acHours × 1.2 × 30) × 0.475 × renewableFactor
homeEnergy      = baseElectricity + acEmissions
```

### Food & Lifestyle (monthly)

| Diet | Daily Factor |
|------|-------------|
| Vegetarian | 2.89 kg CO₂/day |
| Eggetarian | 3.81 kg CO₂/day |
| Mixed | 4.66 kg CO₂/day |
| Non-vegetarian | 5.63 kg CO₂/day |

```
food = (dietDaily × 30) + (foodWasteKg × 2.5 × 52/12)
```

### Totals

```
totalMonthly = transportation + homeEnergy + food
totalYearly  = totalMonthly × 12
treesNeeded  = ceil(totalYearly / 21)
```

---

## Smart Recommendation Engine

The assistant identifies the **highest emission category** and generates dynamic, input-aware recommendations.

### Transportation (highest)
- Public transport swap suggestions with estimated % reduction
- Carpooling advice when weekly car km > 30
- Cycling/walking prompts for short trips
- Flight-to-train alternatives for frequent flyers

### Home Energy (highest)
- AC reduction strategies with estimated savings
- Renewable energy plan recommendations
- Energy efficiency tips (LED, smart strips, appliances)
- Standby power reduction for low-AC users

### Food & Lifestyle (highest)
- Plant-based meal suggestions scaled to current diet
- Food waste reduction with calculated monthly savings
- Diet transition guidance (e.g., non-veg → mixed)
- Composting encouragement for low-waste users

Recommendations **change dynamically** with every assessment recalculation.

---

## Weekly Challenge System

One personalized challenge is generated per assessment based on the highest emission source.

| Condition | Challenge |
|-----------|-----------|
| High car usage | Carpool / transit swap challenge |
| Low car usage | Active commute (walk/cycle) challenge |
| High AC usage | Reduce AC by 30 min daily |
| Low renewable % | Research green energy plan |
| High food waste | Zero waste meal planning |
| Non-veg/mixed diet | Two plant-based meals |

Each challenge includes:
- **Title** — e.g., "Transit Swap Challenge"
- **Description** — specific actionable goal
- **Estimated savings** — kg CO₂/month
- **Progress tracking** — checkbox with localStorage persistence

---

## Eco Score System

| Score | Rating |
|-------|--------|
| 90–100 | Eco Champion |
| 75–89 | Green Guardian |
| 50–74 | Eco Explorer |
| Below 50 | Needs Improvement |

Scoring benchmarks:
- ≤ 150 kg CO₂/month → 100 (excellent)
- 150–600 kg CO₂/month → linear scale 100–50
- ≥ 600 kg CO₂/month → declining score (floor: 10)

Displayed via animated score ring, horizontal progress bar, and color-coded rating badge.

---

## Installation Instructions

No dependencies or build tools required.

### Quick Start

1. Download or clone the project
2. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari)

### Optional: Local Server

```bash
# Python
python -m http.server 8080

# Node.js
npx serve .
```

Visit `http://localhost:8080`

### File Structure

```
EcoGuide-AI/
├── index.html      # Semantic HTML, form, dashboard layout
├── style.css       # Glassmorphism design system, dark mode, responsive
├── script.js       # Modular engines: Carbon, Recommendations, Challenges
└── README.md       # Project documentation
```

---

## Usage

1. Complete the **Carbon Footprint Assessment**
2. Click **Calculate My Footprint**
3. Dashboard activates with annual CO₂, eco score, chart, assistant, and challenge
4. Toggle **dark mode** via the navbar
5. Mark weekly challenge complete — progress saves automatically
6. Reload the page — all data restores from localStorage

---

## Accessibility

- Skip-to-content link for keyboard users
- Semantic landmarks (`header`, `main`, `footer`, `section`, `article`, `fieldset`)
- Proper `<label>` associations and `aria-*` on interactive elements
- `aria-live` regions for dashboard and eco score updates
- Progress bars with `aria-valuenow` and `aria-valuetext`
- Focus-visible outlines and `prefers-reduced-motion` support
- High-contrast color palettes in both light and dark themes

---

## Assumptions

- Emission factors use widely cited IPCC/EPA/DEFRA averages for educational demonstration
- Grid electricity factor: ~0.475 kg CO₂/kWh (global average, not region-specific)
- One mature tree absorbs ~21 kg CO₂/year
- All outputs are **estimates** for awareness — not regulatory-grade reporting

---

## Future Improvements

- **Region-specific grid factors** via geolocation or user-selected country
- **Historical tracking** with trend charts over weeks and months
- **Expanded categories** — shopping, clothing, digital footprint
- **PWA support** for offline access and mobile installation
- **Social sharing** of eco score cards and completed challenges
- **Backend sync** for cross-device data persistence
- **Multi-language support** for global audiences
- **Real-time API integration** for transit and utility data

---

## License

Built for educational and hackathon demonstration purposes. Free to use and modify.

---

<p align="center">
  <strong>EcoGuide AI</strong> — Empowering smarter choices for a greener planet. 🌿
</p>
