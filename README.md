# ⛈️ RainReady Rangers: Flood Preparedness Academy

A premium, child-friendly flood and climate preparedness web application designed for families and children in Karachi. The application guides children through timed home-safety drills, interactive checkups, and seasonal readiness challenges. It features a complete **Agentic AI Workflow** modeling three cooperative agents (Risk, Drill, and Reflection Agents) to build climate resilience habits amidst Karachi's recurring flooding crises.

---

## 🤖 Agentic AI Workflow Architecture

The application implements three specialized agents that interact to provide a tailored safety training experience:

1. **Risk Agent**: 
   - **Role**: Reads neighborhood profiles and climate conditions (e.g. Clifton tides, Lyari River spill, Orangi hills runoff, DHA waterlogging).
   - **Output**: Generates a dynamic storm warning advisory, a localized flood risk evaluation (Low/Moderate/High/Severe), and an active cadet mission profile (e.g. *Operation Nullah Safeguard*).
   
2. **Drill Agent**:
   - **Role**: Takes the Risk Agent's assessment and sequences 4 specialized safety drills.
   - **Output**: Formulates active physical prompts (supplies search, route planning, electrical shutoffs) and sets speed requirements (faster countdown times are triggered for higher risk levels).
   
3. **Reflection Agent**:
   - **Role**: Evaluates the child's response times and quiz correctness logs.
   - **Output**: Grades performance (0-100 score), gives encouraging tactical feedback, outlines specific strengths/weaknesses, awards earned Ranger Badges, and generates a personalized action roadmap for the next mission.

---

## 🌟 Premium Features

- **Dynamic Glassmorphic UI**: Tailored for kids with modern, harmonious gradients, card reflections, and subtle micro-animations.
- **Web Audio API Synth**: Native browser sound effects (ticking clock, urgent alerts, chimes, and badge unlock fanfares) synthesized dynamically without loading bulky external audio files.
- **Radial Ring Countdowns**: SVG-based timers that change colors and pulse warning signs as time runs out.
- **Dual-Engine Execution**:
  - **Generative Mode**: Uses Google Gemini (`gemini-1.5-flash`) to generate creative, context-aware neighborhood reports and custom quizzes.
  - **Simulation Mode**: Fallback rule-based simulator that runs instantly and 100% offline with zero setup required.

---

## 🛠️ Setup & Execution Instructions

Follow these instructions to run the application on your computer:

### Step 1: Install Python
Ensure you have Python 3.9 or higher installed. You can check your version in terminal:
```bash
python --version
```

### Step 2: Open Workspace & Install Dependencies
Open your command prompt or terminal in the project directory:
```bash
cd "C:\Users\HP\Desktop\rainready-rangers"
```
Install the required packages using pip:
```bash
pip install -r requirements.txt
```

### Step 3: Configure Gemini API (Optional)
If you want to use the live Generative AI mode, create a file named `.env` in the root folder (`C:\Users\HP\Desktop\rainready-rangers\.env`) and add your Gemini API key:
```env
GEMINI_API_KEY=your_actual_api_key_here
```
If you do not set an API key, the app will run in **Simulation Mode** using structured offline agent templates.

### Step 4: Run the Server
Launch the Flask web server:
```bash
python app.py
```
You should see:
`★ RainReady Rangers: Simulated Engine is ACTIVE (Set GEMINI_API_KEY to enable AI).` or `★ RainReady Rangers: Gemini AI Engine is ACTIVE.`
`* Running on http://127.0.0.1:5000`

### Step 5: Start Training!
Open your web browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🧭 Cadet Checklist: Neighborhood Flooding Factors
- **Lyari / Malir**: Vulnerable to direct river overflow. Safety drills emphasize immediate electrical shutoffs and high-ground escape routing.
- **Clifton / DHA**: Vulnerable to coastal high tides and storm surges. Safety drills emphasize securing valuables above ground level and storing backup fresh water.
- **Orangi / Slopes**: Vulnerable to steep street-drain currents. Safety drills emphasize staying indoors and avoiding fast-moving street runoff.
