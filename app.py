import os
import json
from flask import Flask, request, jsonify, render_template, send_from_directory
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='static', template_folder='templates')

# Check if Gemini API is available
GEMINI_AVAILABLE = False
try:
    import google.generativeai as genai
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        genai.configure(api_key=api_key)
        GEMINI_AVAILABLE = True
except ImportError:
    pass

# Karachi Neighborhoods Data (for Simulation Fallback)
KARACHI_NEIGHBORHOODS = {
    "Lyari": {
        "vulnerability": "Severe",
        "topography": "Low-lying, congested urban settlement close to Lyari River.",
        "primary_risk": "River overflow and sewage drainage backup causing widespread street flooding.",
        "historical_context": "Highly prone to flash urban flooding; sewage channels often overflow into homes."
    },
    "Clifton": {
        "vulnerability": "High",
        "topography": "Coastal flat area with reclaimed land near the Arabian Sea.",
        "primary_risk": "Coastal storm surges and sea water backflow combined with high tides.",
        "historical_context": "Suffers from waterlogging due to poor storm drains and proximity to coastal tides."
    },
    "DHA": {
        "vulnerability": "High",
        "topography": "Flat coastal plains, heavily built up with asphalt.",
        "primary_risk": "Severe waterlogging on roads due to inadequate storm drainage network and flat terrain.",
        "historical_context": "Faced major urban flooding in recent monsoons, submerging roads for days."
    },
    "Gulshan-e-Iqbal": {
        "vulnerability": "Medium",
        "topography": "Relatively elevated inland residential area.",
        "primary_risk": "Localized flooding near open drains (nullahs) and major roundabouts.",
        "historical_context": "Vulnerable near University Road and drainage channels; roads block up quickly."
    },
    "Orangi Town": {
        "vulnerability": "Medium",
        "topography": "Hilly and sloped informal settlements.",
        "primary_risk": "High-velocity water runoff from hills causing erosion and quick-flowing street channels.",
        "historical_context": "Water runs off hills rapidly, causing heavy currents in streets and flooding houses at the bottom."
    },
    "Malir": {
        "vulnerability": "High",
        "topography": "Semi-rural basin area near Malir River.",
        "primary_risk": "Malir River overflow spilling into adjacent agricultural and residential plains.",
        "historical_context": "Prone to severe flooding when river spillways are opened during intense monsoons."
    }
}

# --- AGENTIC WORKFLOW MOCK / RULE-BASED BACKEND ---

def run_risk_agent_simulated(neighborhood):
    info = KARACHI_NEIGHBORHOODS.get(neighborhood, {
        "vulnerability": "Medium",
        "topography": "General Karachi terrain.",
        "primary_risk": "Street waterlogging and seasonal drainage blockages.",
        "historical_context": "Vulnerable during active monsoon seasons."
    })
    
    vuln = info["vulnerability"]
    if vuln == "Severe":
        risk_level = "SEVERE WARNING"
        advisory = "CRITICAL: Lyari River overflowing. Prepare emergency evacuations and electrical shutdowns."
        mission_title = "Operation Nullah Safeguard"
        mission_desc = "Lyari is facing severe urban flooding from drainage overflow. Help your family secure the home immediately!"
    elif vuln == "High":
        risk_level = "HIGH RISK"
        advisory = f"WARNING: {neighborhood} coastal tides/waterlogging risks. Secure valuables above ground level."
        mission_title = "Operation Storm Surge Shield"
        mission_desc = f"{neighborhood} is highly vulnerable to coastal tidal backflow and drainage congestion. Prepare emergency kits!"
    else:
        risk_level = "MODERATE ALERTS"
        advisory = "ALERT: Localized waterlogging. Clear escape paths and keep flashlights ready."
        mission_title = "Operation Streetflow Scout"
        mission_desc = f"{neighborhood} streets may flood quickly due to downhill runoff or localized blocks. Let's test your safety reflexes!"
        
    return {
        "risk_level": risk_level,
        "vulnerability_score": vuln,
        "topography": info["topography"],
        "primary_risk": info["primary_risk"],
        "historical_context": info["historical_context"],
        "storm_advisory": advisory,
        "mission_title": mission_title,
        "mission_description": mission_desc
    }

def run_drill_agent_simulated(neighborhood, risk_level):
    # Generates custom-sequenced timed preparedness tasks
    tasks = [
        {
            "id": 1,
            "title": "Safe Route Navigation",
            "task_desc": "Walk around your home and identify two high-ground exit routes. Ensure they are free of debris.",
            "time_limit": 60,
            "question": "If your local street is flooded, which exit path is safest to take?",
            "options": [
                "Walking through the water to check the depth",
                "A designated elevated main road away from open drains",
                "Taking a shortcut through a low-lying basement passage"
            ],
            "correct_index": 1,
            "tip": "Avoid walking or driving through moving water. Just 6 inches of moving water can knock you off your feet!",
            "badge_name": "Route Master",
            "badge_icon": "🧭"
        },
        {
            "id": 2,
            "title": "Emergency Supply Hunt",
            "task_desc": "Identify the locations of a torch/flashlight, bottled drinking water, and dry snacks (e.g., biscuits).",
            "time_limit": 90,
            "question": "Why is it important to store clean bottled water before a monsoon storm?",
            "options": [
                "Tap water can get contaminated by flooded sewage systems",
                "It tastes better during rainy weather",
                "To clean the street outside your house"
            ],
            "correct_index": 0,
            "tip": "Karachi's water lines often mix with overflowing sewage during major floods. Always keep sealed drinking water handy.",
            "badge_name": "Supply Scout",
            "badge_icon": "🎒"
        },
        {
            "id": 3,
            "title": "Electrical Shock Guard",
            "task_desc": "Locate the main electricity switch board (with parent supervision) and map key appliances to unplug.",
            "time_limit": 75,
            "question": "What is the very first thing to do if water begins entering the ground floor of your home?",
            "options": [
                "Keep the TV plugged in to watch the weather report",
                "Stand in the water and call an electrician",
                "Unplug major electrical items and switch off the main circuit breaker (DB)"
            ],
            "correct_index": 2,
            "tip": "Electrocution is a major hazard in Karachi during rains. Never touch switches with wet hands, and stay away from electric poles outside.",
            "badge_name": "Power Protector",
            "badge_icon": "⚡"
        },
        {
            "id": 4,
            "title": "School Closure Preparedness",
            "task_desc": "Find plastic bags and wrap your books/stationery. Pack a light emergency change of socks.",
            "time_limit": 60,
            "question": "Why do we pack school materials in sealed plastic bags during heavy rains?",
            "options": [
                "To make the bag lighter",
                "To protect vital schoolbooks from water damage if your backpack gets soaked",
                "To hide them from classmates"
            ],
            "correct_index": 1,
            "tip": "Keeping textbooks dry prevents damage and ensures you are ready to study even during localized school closures.",
            "badge_name": "Rain Ranger",
            "badge_icon": "🌧️"
        }
    ]
    
    # Scale times slightly based on risk levels
    if "SEVERE" in risk_level:
        for t in tasks:
            t["time_limit"] = int(t["time_limit"] * 0.7)  # Kids need to act faster under severe threat!
    elif "HIGH" in risk_level:
        for t in tasks:
            t["time_limit"] = int(t["time_limit"] * 0.85)
            
    return tasks

def run_reflection_agent_simulated(responses):
    # Calculates scores and determines weaknesses
    total_score = 0
    correct_count = 0
    total_drills = len(responses)
    
    strengths = []
    weaknesses = []
    badges_earned = []
    
    for idx, resp in enumerate(responses):
        correct = resp.get("is_correct", False)
        time_spent = resp.get("time_spent", 0)
        time_limit = resp.get("time_limit", 60)
        badge_name = resp.get("badge_name", "Prep Badge")
        badge_icon = resp.get("badge_icon", "🏅")
        drill_title = resp.get("drill_title", "")
        
        # Calculate score component
        if correct:
            correct_count += 1
            drill_score = 75
            # Time bonus if completed in under half time
            if time_spent < (time_limit / 2):
                drill_score += 25
            else:
                drill_score += int(25 * (1 - (time_spent / time_limit)))
            total_score += drill_score
            
            strengths.append(drill_title)
            badges_earned.append({"name": badge_name, "icon": badge_icon})
        else:
            weaknesses.append(drill_title)
            
    final_score = int(total_score / total_drills) if total_drills > 0 else 0
    
    # Determine reflection plan
    if final_score >= 85:
        feedback = "Outstanding job, Ranger! Your reflexes are sharp and your home is well-secured. Karachi is safer with you!"
        next_challenge = "Advancing to Stage 2: Flood Rescue Communications and First-Aid drills."
    elif final_score >= 60:
        feedback = "Great effort! You understand the basics, but speed and attention to electricity or route planning could be improved."
        next_challenge = f"Re-run specific drills focused on {', '.join(weaknesses) if weaknesses else 'speed'} to earn more badges."
    else:
        feedback = "Ranger, safety requires practice. Take your time to review the safety tips and try again. Practice makes resilient!"
        next_challenge = "Review Emergency Supply checklists and repeat the Electrical Shock drill."
        
    return {
        "score": final_score,
        "correct_answers": f"{correct_count}/{total_drills}",
        "feedback": feedback,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "next_challenge_plan": next_challenge,
        "badges_unlocked": badges_earned,
        "resilience_profile": {
            "route_knowledge": 100 if "Safe Route Navigation" in strengths else 40,
            "emergency_supplies": 100 if "Emergency Supply Hunt" in strengths else 40,
            "electrical_safety": 100 if "Electrical Shock Guard" in strengths else 30,
            "school_readiness": 100 if "School Closure Preparedness" in strengths else 50
        }
    }

# --- GEMINI DYNAMIC AGENTS ---

def run_risk_agent_gemini(neighborhood):
    info = KARACHI_NEIGHBORHOODS.get(neighborhood, {"vulnerability": "Medium", "topography": "Karachi", "primary_risk": "Flooding", "historical_context": "Monsoon floods"})
    
    prompt = f"""
    You are the Risk Agent for a children's flood preparedness app called "RainReady Rangers".
    The child selected the neighborhood: {neighborhood}.
    Neighborhood Profile:
    - Vulnerability: {info['vulnerability']}
    - Topography: {info['topography']}
    - Primary Risk: {info['primary_risk']}
    - History: {info['historical_context']}
    
    Generate a kids-friendly (engaging, heroic, slightly dramatic but educational) risk profile.
    Respond ONLY with a JSON object in this format (no markdown blocks, no text outside JSON):
    {{
        "risk_level": "SEVERE WARNING | HIGH RISK | MODERATE ALERTS",
        "vulnerability_score": "{info['vulnerability']}",
        "topography": "short kid-friendly topography description",
        "primary_risk": "short description of why water floods here",
        "historical_context": "quick historical fact written for kids",
        "storm_advisory": "1-sentence scary but actionable weather alert banner",
        "mission_title": "Cool Ranger Mission Title",
        "mission_description": "2-sentence prompt initiating the safety drill"
    }}
    """
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Clean markdown code block wraps if LLM adds them
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception as e:
        print(f"Gemini API Error in Risk Agent: {e}. Falling back to simulation.")
        return run_risk_agent_simulated(neighborhood)

def run_drill_agent_gemini(neighborhood, risk_data):
    prompt = f"""
    You are the Drill Agent for "RainReady Rangers" web app. 
    The current neighborhood is {neighborhood} with a risk level of {risk_data['risk_level']}.
    Mission Title: {risk_data['mission_title']}.
    Mission Details: {risk_data['mission_description']}.
    
    Sequence 4 timed preparedness tasks for children (8-14 years old) in Karachi.
    Task topics must cover:
    1. Safe escape routing (e.g. avoiding drains, main road elevations).
    2. Emergency gear (e.g. torch, power banks, bottled water).
    3. Electrical safety (e.g. unplugging wires, avoiding poles).
    4. Rainy day school bags (e.g. plastic sheet, backup socks, emergency contact note).

    Respond ONLY with a JSON array of 4 objects. No markdown, no comments.
    Format:
    [
        {{
            "id": 1,
            "title": "Task title",
            "task_desc": "What the kid should physically search or check in the house (30 words max)",
            "time_limit": 60 (time limit in seconds, range 45-120),
            "question": "A multiple choice question testing the safety rule of this task",
            "options": ["Option A", "Option B", "Option C"],
            "correct_index": 0 (index of the correct answer),
            "tip": "Short educational safety fact for kids in Karachi (e.g. electrocution hazards, nullah currents)",
            "badge_name": "Badge Title",
            "badge_icon": "Single Emoji"
        }},
        ...
    ]
    """
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception as e:
        print(f"Gemini API Error in Drill Agent: {e}. Falling back to simulation.")
        return run_drill_agent_simulated(neighborhood, risk_data['risk_level'])

def run_reflection_agent_gemini(responses):
    prompt = f"""
    You are the Reflection Agent for "RainReady Rangers".
    Review the child's response logs for the flood preparedness drills:
    {json.dumps(responses)}
    
    Evaluate their performance, score them, and formulate a constructive reflection feedback sheet.
    Respond ONLY with a JSON object:
    {{
        "score": 0-100 (integer score calculating correct choices and time efficiency),
        "correct_answers": "X/4 (string ratio of correct responses)",
        "feedback": "Encouraging, ranger-themed feedback for kids (2-3 sentences)",
        "strengths": ["List of topics they got right"],
        "weaknesses": ["List of topics they got wrong or took too long"],
        "next_challenge_plan": "Next training mission roadmap targeting their weaker points",
        "badges_unlocked": [
            {{"name": "Badge Name", "icon": "Emoji"}} 
            (Only include badges for the questions they answered correctly)
        ],
        "resilience_profile": {{
            "route_knowledge": 0-100 score,
            "emergency_supplies": 0-100 score,
            "electrical_safety": 0-100 score,
            "school_readiness": 0-100 score
        }}
    }}
    """
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception as e:
        print(f"Gemini API Error in Reflection Agent: {e}. Falling back to simulation.")
        return run_reflection_agent_simulated(responses)

# --- ROUTES ---

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/neighborhoods', methods=['GET'])
def get_neighborhoods():
    return jsonify(KARACHI_NEIGHBORHOODS)

@app.route('/api/start-mission', methods=['POST'])
def start_mission():
    data = request.json or {}
    neighborhood = data.get("neighborhood", "Clifton")
    
    if GEMINI_AVAILABLE:
        risk_data = run_risk_agent_gemini(neighborhood)
        drills = run_drill_agent_gemini(neighborhood, risk_data)
    else:
        risk_data = run_risk_agent_simulated(neighborhood)
        drills = run_drill_agent_simulated(neighborhood, risk_data["risk_level"])
        
    return jsonify({
        "risk_assessment": risk_data,
        "drills": drills
    })

@app.route('/api/submit-drill', methods=['POST'])
def submit_drill():
    data = request.json or {}
    responses = data.get("responses", [])
    
    if GEMINI_AVAILABLE:
        reflection = run_reflection_agent_gemini(responses)
    else:
        reflection = run_reflection_agent_simulated(responses)
        
    return jsonify({
        "reflection": reflection
    })

if __name__ == '__main__':
    # Print status of Gemini API integration
    if GEMINI_AVAILABLE:
        print("★ RainReady Rangers: Gemini AI Engine is ACTIVE.")
    else:
        print("★ RainReady Rangers: Simulated Engine is ACTIVE (Set GEMINI_API_KEY to enable AI).")
        
    app.run(debug=True, host='0.0.0.0', port=5000)
