// RainReady Rangers - App Engine

// Global App State
const state = {
    rangerName: '',
    neighborhood: '',
    riskAssessment: null,
    drills: [],
    currentDrillIndex: 0,
    responses: [],
    timeLeft: 0,
    timeLimit: 0,
    timeSpent: 0,
    timerInterval: null,
    audioCtx: null
};

// Web Audio API Sound Synthesizer
function initAudio() {
    if (!state.audioCtx) {
        state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    try {
        initAudio();
        const ctx = state.audioCtx;
        if (!ctx) return;

        // Resume AudioContext if suspended (browser security policy)
        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'tick') {
            // Short mechanical woodblock tick
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(800, now);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } 
        else if (type === 'tick-critical') {
            // High warning beep
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1200, now);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.start(now);
            osc.stop(now + 0.08);
        }
        else if (type === 'chime') {
            // Happy success chord (C major triad arpeggio)
            const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            freqs.forEach((freq, index) => {
                const subOsc = ctx.createOscillator();
                const subGain = ctx.createGain();
                subOsc.connect(subGain);
                subGain.connect(ctx.destination);
                
                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(freq, now + index * 0.08);
                
                subGain.gain.setValueAtTime(0.1, now + index * 0.08);
                subGain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.3);
                
                subOsc.start(now + index * 0.08);
                subOsc.stop(now + index * 0.08 + 0.4);
            });
        } 
        else if (type === 'buzz') {
            // Low error buzz
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(80, now + 0.35);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        }
        else if (type === 'unlock') {
            // Level up / Badge unlock fanfare
            const baseFreq = 440; // A4
            const notes = [0, 4, 7, 12, 16, 24]; // Major arpeggio semitones
            notes.forEach((semitone, index) => {
                const subOsc = ctx.createOscillator();
                const subGain = ctx.createGain();
                subOsc.connect(subGain);
                subGain.connect(ctx.destination);
                
                const freq = baseFreq * Math.pow(2, semitone / 12);
                subOsc.type = 'triangle';
                subOsc.frequency.setValueAtTime(freq, now + index * 0.06);
                
                subGain.gain.setValueAtTime(0.12, now + index * 0.06);
                subGain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.06 + 0.4);
                
                subOsc.start(now + index * 0.06);
                subOsc.stop(now + index * 0.06 + 0.5);
            });
        }
    } catch (e) {
        console.warn("Audio Context sound blocked or not supported:", e);
    }
}

// Navigation helpers
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.remove('active');
    });
    const target = document.getElementById(screenId);
    target.classList.add('active');
    target.classList.add('fade-in');
}

// Initial application hook
document.addEventListener('DOMContentLoaded', () => {
    // Check if Ranger Profile is saved locally
    const savedName = localStorage.getItem('rangerName');
    const savedNeighborhood = localStorage.getItem('rangerNeighborhood');
    
    if (savedName && savedNeighborhood) {
        document.getElementById('input-ranger-name').value = savedName;
        document.getElementById('select-neighborhood').value = savedNeighborhood;
    }
    
    // Wire Welcome screen launch button
    document.getElementById('btn-enter-hq').addEventListener('click', enterHQ);
    
    // Wire drill launch button
    document.getElementById('btn-start-drill').addEventListener('click', startDrillCockpit);
    
    // Wire Drill validation buttons
    document.getElementById('btn-submit-step').addEventListener('click', handleStepSubmission);
    
    // Wire Return to HQ button
    document.getElementById('btn-return-hq').addEventListener('click', () => {
        showScreen('screen-hq');
    });
    
    // Wire reset button
    document.getElementById('btn-reset-ranger').addEventListener('click', () => {
        localStorage.removeItem('rangerName');
        localStorage.removeItem('rangerNeighborhood');
        state.rangerName = '';
        state.neighborhood = '';
        document.getElementById('ranger-status').style.display = 'none';
        showScreen('screen-welcome');
    });
});

// Trigger Welcome -> Ranger HQ screen transition
async function enterHQ() {
    const nameInput = document.getElementById('input-ranger-name').value.trim();
    const neighborhoodSelect = document.getElementById('select-neighborhood').value;
    
    if (!nameInput) {
        alert("Please enter a callsign name to initialize!");
        return;
    }
    
    state.rangerName = nameInput;
    state.neighborhood = neighborhoodSelect;
    
    // Store in localStorage
    localStorage.setItem('rangerName', nameInput);
    localStorage.setItem('rangerNeighborhood', neighborhoodSelect);
    
    // Initialize Web Audio
    initAudio();
    playSound('chime');
    
    // Render static name fields
    document.getElementById('ranger-name-display').innerText = state.rangerName;
    document.getElementById('neighborhood-display').innerText = state.neighborhood;
    
    const statusBadge = document.getElementById('ranger-status');
    statusBadge.innerText = "Cadet Ranger";
    statusBadge.style.display = "block";
    
    // Load Mission Briefing from Risk Agent & Drill Agent API
    try {
        const response = await fetch('/api/start-mission', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ neighborhood: state.neighborhood, rangerName: state.rangerName })
        });
        
        const data = await response.json();
        
        state.riskAssessment = data.risk_assessment;
        state.drills = data.drills;
        
        // Update HQ Risk Panel
        const advisoryBanner = document.getElementById('storm-alert');
        const advisoryText = document.getElementById('alert-text');
        const level = state.riskAssessment.risk_level;
        
        advisoryText.innerText = state.riskAssessment.storm_advisory;
        
        if (level.includes('SEVERE')) {
            advisoryBanner.className = "alert-banner";
        } else {
            advisoryBanner.className = "alert-banner moderate";
        }
        
        document.getElementById('hq-mission-title').innerText = state.riskAssessment.mission_title;
        document.getElementById('hq-mission-desc').innerText = state.riskAssessment.mission_description;
        
        // Statistics list
        document.getElementById('stat-vuln').innerText = state.riskAssessment.vulnerability_score;
        document.getElementById('stat-vuln').className = `stat-val ${state.riskAssessment.vulnerability_score.toLowerCase()}`;
        document.getElementById('stat-terrain').innerText = state.riskAssessment.topography;
        document.getElementById('stat-hazard').innerText = state.riskAssessment.primary_risk;
        
        showScreen('screen-hq');
        
    } catch (e) {
        console.error("API error during mission start:", e);
        alert("Unable to reach Ranger HQ server. Please make sure the Flask backend is running.");
    }
}

// Initialise active drills sequence
function startDrillCockpit() {
    state.currentDrillIndex = 0;
    state.responses = [];
    showScreen('screen-drill');
    loadDrillStep(state.currentDrillIndex);
}

// Load active step data into Drill cockpit
function loadDrillStep(index) {
    if (index >= state.drills.length) {
        submitMissionDrills();
        return;
    }
    
    const drill = state.drills[index];
    
    // UI elements update
    document.getElementById('drill-title-display').innerText = `Drill ${index + 1}: ${drill.title}`;
    document.getElementById('drill-desc-display').innerText = `Active Task: Karachi Flood Cadet Training`;
    document.getElementById('task-prompt-text').innerText = drill.task_desc;
    document.getElementById('drill-question-text').innerText = drill.question;
    
    // Render options list
    const optionsContainer = document.getElementById('drill-options-list');
    optionsContainer.innerHTML = '';
    
    drill.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span>${String.fromCharCode(65 + idx)}.</span> ${opt}`;
        btn.addEventListener('click', () => selectOption(idx, btn));
        optionsContainer.appendChild(btn);
    });
    
    // Reset submission button state
    const submitBtn = document.getElementById('btn-submit-step');
    submitBtn.innerText = "Verify & Lock Answer";
    submitBtn.className = "btn btn-success";
    submitBtn.disabled = true;
    
    // Hide tip box
    document.getElementById('drill-tip-box').style.display = 'none';
    
    // Reset selection index
    state.selectedOptionIndex = null;
    state.isStepVerified = false;
    
    // Setup timer
    state.timeLimit = drill.time_limit;
    state.timeLeft = drill.time_limit;
    state.timeSpent = 0;
    
    updateTimerUI();
    
    // Start countdown ticking
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(tickTimer, 1000);
}

// Selection click handler
function selectOption(index, element) {
    if (state.isStepVerified) return; // Prevent change after checking
    
    state.selectedOptionIndex = index;
    
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    element.classList.add('selected');
    
    // Enable submit
    document.getElementById('btn-submit-step').disabled = false;
}

// Decrement timer callback
function tickTimer() {
    state.timeLeft--;
    state.timeSpent++;
    
    updateTimerUI();
    
    if (state.timeLeft <= 0) {
        clearInterval(state.timerInterval);
        handleTimerExpiry();
    }
}

// Redraw SVG ring and labels
function updateTimerUI() {
    const fill = document.getElementById('timer-fill');
    const textDisplay = document.getElementById('timer-text-display');
    const container = document.getElementById('timer-container');
    
    textDisplay.innerText = state.timeLeft;
    
    // SVG radial fill calculation
    const pct = state.timeLeft / state.timeLimit;
    const offset = 251.2 * (1 - pct);
    fill.style.strokeDashoffset = offset;
    
    // Warning sounds and styles
    if (state.timeLeft <= 10) {
        container.classList.add('critical');
        playSound('tick-critical');
    } else {
        container.classList.remove('critical');
        if (state.timeLeft % 2 === 0) {
            playSound('tick');
        }
    }
}

// Handles timeout situation
function handleTimerExpiry() {
    state.isStepVerified = true;
    playSound('buzz');
    
    const drill = state.drills[state.currentDrillIndex];
    
    // Reveal correct index as warning
    document.querySelectorAll('.option-btn').forEach((btn, idx) => {
        if (idx === drill.correct_index) {
            btn.classList.add('correct');
        } else {
            btn.classList.add('wrong');
        }
        btn.disabled = true;
    });
    
    // Tip box warning
    document.getElementById('drill-tip-text').innerText = "TIME OUT! " + drill.tip;
    document.getElementById('drill-tip-box').style.display = 'block';
    document.getElementById('drill-tip-box').style.borderColor = 'var(--danger-red)';
    document.getElementById('drill-tip-box').style.background = 'rgba(239, 68, 68, 0.1)';
    
    // Save response as wrong
    state.responses.push({
        drill_id: drill.id,
        drill_title: drill.title,
        badge_name: drill.badge_name,
        badge_icon: drill.badge_icon,
        is_correct: false,
        time_spent: state.timeLimit,
        time_limit: state.timeLimit
    });
    
    const submitBtn = document.getElementById('btn-submit-step');
    submitBtn.disabled = false;
    setupStepNextAction();
}

// Handles user clicking check answer
function handleStepSubmission() {
    const submitBtn = document.getElementById('btn-submit-step');
    
    // If already verified, clicking button advances screen
    if (state.isStepVerified) {
        clearInterval(state.timerInterval);
        state.currentDrillIndex++;
        loadDrillStep(state.currentDrillIndex);
        return;
    }
    
    // Otherwise, verify selection
    clearInterval(state.timerInterval);
    state.isStepVerified = true;
    
    const drill = state.drills[state.currentDrillIndex];
    const isCorrect = state.selectedOptionIndex === drill.correct_index;
    
    document.querySelectorAll('.option-btn').forEach((btn, idx) => {
        if (idx === drill.correct_index) {
            btn.classList.add('correct');
        } else if (idx === state.selectedOptionIndex) {
            btn.classList.add('wrong');
        }
        btn.disabled = true;
    });
    
    // Show tip description
    document.getElementById('drill-tip-text').innerText = drill.tip;
    document.getElementById('drill-tip-box').style.display = 'block';
    document.getElementById('drill-tip-box').style.borderColor = isCorrect ? 'var(--success-emerald)' : 'var(--danger-red)';
    document.getElementById('drill-tip-box').style.background = isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)';
    
    if (isCorrect) {
        playSound('chime');
    } else {
        playSound('buzz');
    }
    
    // Log response
    state.responses.push({
        drill_id: drill.id,
        drill_title: drill.title,
        badge_name: drill.badge_name,
        badge_icon: drill.badge_icon,
        is_correct: isCorrect,
        time_spent: state.timeSpent,
        time_limit: state.timeLimit
    });
    
    setupStepNextAction();
}

// Advance button config helper
function setupStepNextAction() {
    const submitBtn = document.getElementById('btn-submit-step');
    const isLast = state.currentDrillIndex === state.drills.length - 1;
    
    submitBtn.innerText = isLast ? "Complete Mission & See Score 🎓" : "Lock in & Proceed to Next Drill ➡️";
    submitBtn.className = "btn btn-secondary";
}

// Submit all responses to Reflection Agent API
async function submitMissionDrills() {
    try {
        const response = await fetch('/api/submit-drill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ responses: state.responses })
        });
        
        const data = await response.json();
        const reflection = data.reflection;
        
        // Render reflection results
        showScreen('screen-reflection');
        playSound('unlock');
        
        // Animated Score Radial
        const scoreVal = document.getElementById('reflection-score');
        const radialContainer = document.querySelector('.score-radial');
        
        let currentDraw = 0;
        const targetScore = reflection.score;
        
        const drawInterval = setInterval(() => {
            if (currentDraw >= targetScore) {
                clearInterval(drawInterval);
            }
            scoreVal.innerText = currentDraw;
            radialContainer.style.background = `radial-gradient(circle, var(--bg-card) 45%, transparent 46%), conic-gradient(var(--primary-teal) ${currentDraw * 3.6}deg, var(--bg-dark) 0deg)`;
            currentDraw++;
        }, 15);
        
        // Report text fields
        document.getElementById('reflection-feedback').innerText = `"${reflection.feedback}"`;
        
        // Strengths & Weaknesses lists
        const strengthsList = document.getElementById('reflection-strengths');
        strengthsList.innerHTML = '';
        if (reflection.strengths.length === 0) {
            strengthsList.innerHTML = '<li>None completed successfully</li>';
        } else {
            reflection.strengths.forEach(s => {
                const li = document.createElement('li');
                li.innerText = s;
                strengthsList.appendChild(li);
            });
        }
        
        const weaknessesList = document.getElementById('reflection-weaknesses');
        weaknessesList.innerHTML = '';
        if (reflection.weaknesses.length === 0) {
            weaknessesList.innerHTML = '<li>None! Clean safety record.</li>';
        } else {
            reflection.weaknesses.forEach(w => {
                const li = document.createElement('li');
                li.innerText = w;
                weaknessesList.appendChild(li);
            });
        }
        
        // Update HQ status badge rank
        const statusBadge = document.getElementById('ranger-status');
        if (reflection.score >= 90) {
            statusBadge.innerText = "Resilience Captain";
            statusBadge.style.background = "rgba(16, 185, 129, 0.2)";
            statusBadge.style.borderColor = "var(--success-emerald)";
            statusBadge.style.color = "var(--success-emerald)";
        } else if (reflection.score >= 70) {
            statusBadge.innerText = "Senior Ranger";
            statusBadge.style.background = "rgba(249, 115, 22, 0.2)";
            statusBadge.style.borderColor = "var(--warning-orange)";
            statusBadge.style.color = "var(--warning-orange)";
        } else {
            statusBadge.innerText = "Cadet Ranger";
            statusBadge.style.background = "rgba(14, 165, 233, 0.15)";
            statusBadge.style.borderColor = "var(--primary-teal)";
            statusBadge.style.color = "var(--primary-teal)";
        }
        
        // Render Awarded Ribbon
        const ribbonContainer = document.getElementById('unlocked-ribbon-container');
        ribbonContainer.innerHTML = '';
        
        if (reflection.badges_unlocked.length === 0) {
            ribbonContainer.innerHTML = '<span style="font-size: 0.9rem; color: var(--text-secondary);">No badges earned this run. Keep practicing!</span>';
        } else {
            reflection.badges_unlocked.forEach((b, idx) => {
                const badge = document.createElement('div');
                badge.className = 'badge-item ribbon-badge';
                badge.style.animationDelay = `${idx * 0.15}s`;
                badge.innerHTML = `
                    <span class="badge-icon">${b.icon}</span>
                    <span class="badge-title">${b.name}</span>
                `;
                ribbonContainer.appendChild(badge);
            });
        }
        
        // Update Badge Vault state on HQ screen
        document.querySelectorAll('.badge-item').forEach(vaultItem => {
            const title = vaultItem.querySelector('.badge-title').innerText;
            const isUnlocked = reflection.badges_unlocked.some(b => b.name === title);
            
            if (isUnlocked) {
                vaultItem.classList.remove('locked');
                vaultItem.querySelector('.locked-tooltip').setAttribute('data-tooltip', 'Unlocked!');
            }
        });
        
        // Update Action Plan
        document.getElementById('roadmap-desc').innerText = reflection.next_challenge_plan;
        
        // Update HQ resilience progress bars
        updateHQMetrics(reflection.resilience_profile);
        
    } catch (e) {
        console.error("API error submitting responses:", e);
        alert("Failed to submit drill data to server.");
    }
}

// Animation transition helper for dashboard metrics
function updateHQMetrics(profile) {
    const metrics = [
        { id: 'bar-route', valId: 'metric-route-val', val: profile.route_knowledge },
        { id: 'bar-supply', valId: 'metric-supply-val', val: profile.emergency_supplies },
        { id: 'bar-power', valId: 'metric-power-val', val: profile.electrical_safety },
        { id: 'bar-school', valId: 'metric-school-val', val: profile.school_readiness }
    ];
    
    metrics.forEach(m => {
        document.getElementById(m.valId).innerText = `${m.val}%`;
        document.getElementById(m.id).style.width = `${m.val}%`;
    });
}
