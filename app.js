// Application State & Logic - Prime Clean Home

// Initialize default state
const DEFAULT_MEMBERS = [
    { name: "Dad", avatar: "👨", photo: "assets/images/dad.jpg", xp: 0, role: "Chief Inspector", badges: ["Pioneer"] },
    { name: "Mom", avatar: "👩", photo: "assets/images/mom.jpg", xp: 0, role: "Organizer Queen", badges: ["Strategist"] },
    { name: "Suryansh Soni", avatar: "👦", photo: "assets/images/son1_suryansh.jpg", xp: 0, role: "Son 1", badges: ["Fast Sweeper"] },
    { name: "Nilax Soni", avatar: "🧒", photo: "assets/images/son2_nilax.jpg", xp: 0, role: "Son 2", badges: ["Detail King"] }
];

const DEFAULT_CHORES = [
    // Saturday Chores
    { id: "sat-1", name: "Sanitize and scrub toilet bowl", zone: "toilet", xp: 20, day: "Saturday", assignee: 0, completed: false },
    { id: "sat-2", name: "Wipe down sink faucet, basin & counters", zone: "sink", xp: 10, day: "Saturday", assignee: 2, completed: false },
    { id: "sat-3", name: "Clean and shine vanity mirrors", zone: "sink", xp: 10, day: "Saturday", assignee: 3, completed: false },
    { id: "sat-4", name: "Scrub shower floor & bath tub", zone: "shower", xp: 20, day: "Saturday", assignee: 1, completed: false },
    
    // Sunday Chores
    { id: "sun-2", name: "Deep scrub wall grout & tiles", zone: "shower", xp: 30, day: "Sunday", assignee: 0, completed: false },
    { id: "sun-3", name: "Squeegee shower screen and glass door", zone: "shower", xp: 10, day: "Sunday", assignee: 3, completed: false },
    { id: "sun-4", name: "Sanitize toilet outer surfaces and handle", zone: "toilet", xp: 15, day: "Sunday", assignee: 1, completed: false },
    { id: "sun-5", name: "Wipe bathroom door handle & light switches", zone: "sink", xp: 10, day: "Sunday", assignee: 2, completed: false }
];

const DEFAULT_REWARDS = [
    { title: "Pick Sunday Family Movie", cost: 30 },
    { title: "1 Hour Extra Video Games / Screen Time", cost: 50 },
    { title: "Free Pass from Saturday Dishwashing", cost: 40 },
    { title: "Choose Weekend Dinner Menu", cost: 80 }
];

// App State
let state = {
    members: [],
    chores: [],
    rewards: [],
    currentDay: "Saturday",
    currentFilter: "all",
    soundEnabled: true,
    activeGroup: 0 // 0: Parents, 1: Sons
};

function getCalendarWeekNumber() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
    const week1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}

function getActiveMemberIndices() {
    return state.activeGroup === 0 ? [0, 1] : [2, 3];
}

function reassignChoresToActiveGroup() {
    const activeIndices = getActiveMemberIndices();
    const satChores = state.chores.filter(c => c.day === "Saturday");
    satChores.forEach((c, idx) => {
        c.assignee = activeIndices[idx % 2];
    });
    
    const sunChores = state.chores.filter(c => c.day === "Sunday");
    sunChores.forEach((c, idx) => {
        c.assignee = activeIndices[idx % 2];
    });
}

// Colors for wheel and charts
const MEMBER_COLORS = [
    "hsl(180, 70%, 45%)", // Cyan
    "hsl(195, 75%, 50%)", // Blue
    "hsl(270, 70%, 65%)", // Purple
    "hsl(145, 70%, 48%)"  // Mint Green
];

// Audio Context for Chimes (Web Audio API)
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    if (!state.soundEnabled) return;
    try {
        initAudio();
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        const now = audioCtx.currentTime;
        
        if (type === 'success') {
            // Sweet achievement chime: major chord arpeggio
            const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            freqs.forEach((freq, index) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + index * 0.08);
                
                gain.gain.setValueAtTime(0, now + index * 0.08);
                gain.gain.linearRampToValueAtTime(0.12, now + index * 0.08 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.35);
                
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.start(now + index * 0.08);
                osc.stop(now + index * 0.08 + 0.4);
            });
        } else if (type === 'alarm') {
            // Alarm beep: repeating soft pulse
            for (let i = 0; i < 3; i++) {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, now + i * 0.25); // A5
                
                gain.gain.setValueAtTime(0, now + i * 0.25);
                gain.gain.linearRampToValueAtTime(0.1, now + i * 0.25 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.25 + 0.2);
                
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.start(now + i * 0.25);
                osc.stop(now + i * 0.25 + 0.25);
            }
        } else if (type === 'spin') {
            // Soft mechanical tick
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, now);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.06);
        }
    } catch (e) {
        console.error("Audio error", e);
    }
}

// Custom Confetti Particle System
const confettiCanvas = document.getElementById('confetti-canvas');
const cCtx = confettiCanvas.getContext('2d');
let confettiParticles = [];
let confettiAnimationId = null;

function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfettiCanvas);
resizeConfettiCanvas();

class ConfettiParticle {
    constructor() {
        this.x = Math.random() * confettiCanvas.width;
        this.y = -20;
        this.size = Math.random() * 8 + 6;
        this.color = `hsl(${Math.random() * 360}, 90%, 60%)`;
        this.speedX = Math.random() * 3 - 1.5;
        this.speedY = Math.random() * 4 + 4;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 4 - 2;
    }
    
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.rotation += this.rotationSpeed;
    }
    
    draw() {
        cCtx.save();
        cCtx.translate(this.x, this.y);
        cCtx.rotate((this.rotation * Math.PI) / 180);
        cCtx.fillStyle = this.color;
        cCtx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        cCtx.restore();
    }
}

function launchConfetti() {
    cancelAnimationFrame(confettiAnimationId);
    confettiParticles = [];
    for (let i = 0; i < 150; i++) {
        confettiParticles.push(new ConfettiParticle());
    }
    
    function animateConfetti() {
        cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        
        confettiParticles.forEach((p, idx) => {
            p.update();
            p.draw();
            // remove offscreen particles
            if (p.y > confettiCanvas.height) {
                confettiParticles.splice(idx, 1);
            }
        });
        
        if (confettiParticles.length > 0) {
            confettiAnimationId = requestAnimationFrame(animateConfetti);
        } else {
            cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        }
    }
    animateConfetti();
}

// LocalStorage helpers
function loadState() {
    const saved = localStorage.getItem("prime_clean_home_state");
    if (saved) {
        try {
            state = JSON.parse(saved);
            // Ensure compatibility
            if (!state.rewards) state.rewards = DEFAULT_REWARDS;
            if (state.chores) {
                state.chores = state.chores.filter(c => c.zone !== "floor");
            }
            // Rename default members and assign photos
            if (state.members) {
                const photoMap = {
                    "Dad": "assets/images/dad.jpg",
                    "Mom": "assets/images/mom.jpg",
                    "Suryansh Soni": "assets/images/son1_suryansh.jpg",
                    "Nilax Soni": "assets/images/son2_nilax.jpg"
                };
                state.members.forEach(m => {
                    if (m.name === "Liam") m.name = "Suryansh Soni";
                    if (m.name === "Ethan") m.name = "Nilax Soni";
                    if (!m.photo && photoMap[m.name]) m.photo = photoMap[m.name];
                });
            }
            if (state.activeGroup === undefined) {
                state.activeGroup = getCalendarWeekNumber() % 2;
            }
        } catch (e) {
            console.error("Failed to load local storage", e);
            setupDefaults();
        }
    } else {
        setupDefaults();
    }
}

function saveState() {
    localStorage.setItem("prime_clean_home_state", JSON.stringify(state));
}

function setupDefaults() {
    state.members = JSON.parse(JSON.stringify(DEFAULT_MEMBERS));
    state.chores = JSON.parse(JSON.stringify(DEFAULT_CHORES));
    state.rewards = JSON.parse(JSON.stringify(DEFAULT_REWARDS));
    state.currentDay = "Saturday";
    state.currentFilter = "all";
    state.soundEnabled = true;
    state.activeGroup = getCalendarWeekNumber() % 2;
    reassignChoresToActiveGroup();
    saveState();
}

// UI Elements Reference
const familyMembersListEl = document.getElementById("family-members-list");
const leaderboardListEl = document.getElementById("leaderboard-list");
const choreListEl = document.getElementById("chore-list");
const currentDayTitleEl = document.getElementById("current-day-title");
const currentDaySubtitleEl = document.getElementById("current-day-subtitle");
const globalProgressTextEl = document.getElementById("global-progress-text");
const globalProgressBarEl = document.getElementById("global-progress-bar");
const satStatusBadgeEl = document.getElementById("sat-status-badge");
const sunStatusBadgeEl = document.getElementById("sun-status-badge");
const activeCleanerEl = document.getElementById("active-cleaner");
const viewSaturdayBtn = document.getElementById("view-saturday-btn");
const viewSundayBtn = document.getElementById("view-sunday-btn");
const soundToggle = document.getElementById("sound-toggle");

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
    loadState();
    
    // Set sound switch state
    soundToggle.checked = state.soundEnabled;
    soundToggle.addEventListener("change", (e) => {
        state.soundEnabled = e.target.checked;
        saveState();
    });
    
    // Bind main action buttons
    viewSaturdayBtn.addEventListener("click", () => switchDay("Saturday"));
    viewSundayBtn.addEventListener("click", () => switchDay("Sunday"));
    document.getElementById("toggle-rotation-btn").addEventListener("click", () => {
        state.activeGroup = state.activeGroup === 0 ? 1 : 0;
        reassignChoresToActiveGroup();
        saveState();
        renderAll();
        playSound('success');
    });
    
    // Modal controls: Edit Member
    const editMemberModal = document.getElementById("edit-member-modal");
    document.getElementById("close-edit-modal").addEventListener("click", () => editMemberModal.classList.remove("active"));
    document.getElementById("cancel-edit-btn").addEventListener("click", () => editMemberModal.classList.remove("active"));
    document.getElementById("save-member-btn").addEventListener("click", saveMemberChanges);
    
    // Modal controls: Add Task
    const addTaskModal = document.getElementById("add-task-modal");
    document.getElementById("add-task-btn").addEventListener("click", openAddTaskModal);
    document.getElementById("close-add-modal").addEventListener("click", () => addTaskModal.classList.remove("active"));
    document.getElementById("cancel-add-btn").addEventListener("click", () => addTaskModal.classList.remove("active"));
    document.getElementById("save-task-btn").addEventListener("click", saveNewTask);
    
    // Modal controls: Spin Wheel
    const rotatorModal = document.getElementById("rotator-modal");
    document.getElementById("open-rotator-btn").addEventListener("click", openRotatorModal);
    document.getElementById("close-rotator-modal").addEventListener("click", () => rotatorModal.classList.remove("active"));
    document.getElementById("spin-wheel-btn").addEventListener("click", spinChoreWheel);
    document.getElementById("auto-assign-all-btn").addEventListener("click", autoAssignAll);
    
    // Modal controls: Settings & Rewards
    const settingsModal = document.getElementById("settings-modal");
    document.getElementById("open-settings-btn").addEventListener("click", openSettingsModal);
    document.getElementById("close-settings-modal").addEventListener("click", () => settingsModal.classList.remove("active"));
    
    // Settings tabs logic
    const tabButtons = document.querySelectorAll(".settings-tab-btn");
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".settings-tab-content").forEach(tc => tc.classList.remove("active"));
            
            btn.classList.add("active");
            document.getElementById(`settings-tab-${btn.dataset.settingsTab}`).classList.add("active");
        });
    });
    
    // Settings Actions
    document.getElementById("add-reward-btn").addEventListener("click", addNewReward);
    document.getElementById("reset-progress-btn").addEventListener("click", resetProgress);
    document.getElementById("factory-reset-btn").addEventListener("click", factoryReset);
    
    // Filter chip listeners
    document.querySelectorAll(".filter-chip").forEach(chip => {
        chip.addEventListener("click", (e) => {
            document.querySelectorAll(".filter-chip").forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            state.currentFilter = chip.dataset.filter;
            renderChores();
        });
    });
    
    // Clean Timers setup
    setupCleaningTimers();
    
    // Suggestion box submission logic
    const suggestionForm = document.getElementById("suggestion-form");
    if (suggestionForm) {
        suggestionForm.addEventListener("submit", function(e) {
            e.preventDefault();
            const sender = document.getElementById("suggestion-member").value;
            const msg = document.getElementById("suggestion-message").value;
            const btn = document.getElementById("send-suggestion-btn");
            const successMsg = document.getElementById("suggestion-success-msg");
            
            btn.disabled = true;
            btn.innerHTML = `Sending...`;
            
            fetch("https://formsubmit.co/ajax/homeprimeclean@gmail.com", {
                method: "POST",
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    Sender: sender,
                    Message: msg,
                    _subject: `Prime Clean Home Suggestion from ${sender}`,
                    _honey: ""
                })
            })
            .then(res => {
                if (res.ok) return res.json();
                throw new Error("Failed to send message.");
            })
            .then(data => {
                btn.style.display = "none";
                successMsg.style.display = "block";
                playSound('success');
                launchConfetti();
                
                setTimeout(() => {
                    suggestionForm.reset();
                    btn.style.display = "inline-flex";
                    btn.disabled = false;
                    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Submit Suggestion`;
                    successMsg.style.display = "none";
                }, 4000);
            })
            .catch(err => {
                alert("Error sending suggestion: " + err.message);
                btn.disabled = false;
                btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Submit Suggestion`;
            });
        });
    }

    // Initial Render
    renderAll();
});

// Switch day tab
function switchDay(day) {
    state.currentDay = day;
    if (day === "Saturday") {
        viewSaturdayBtn.classList.add("active");
        viewSundayBtn.classList.remove("active");
    } else {
        viewSaturdayBtn.classList.remove("active");
        viewSundayBtn.classList.add("active");
    }
    currentDayTitleEl.textContent = `${day} Chores`;
    currentDaySubtitleEl.textContent = `Clean tasks assigned for ${day}`;
    renderChores();
}

// Render everything
function renderAll() {
    renderFamily();
    renderLeaderboard();
    renderChores();
    renderMetrics();
    renderRotationBanner();
}

function renderRotationBanner() {
    const teamEl = document.getElementById("rotation-active-team");
    if (!teamEl) return;
    
    if (state.activeGroup === 0) {
        teamEl.innerHTML = `Parents' Turn (Dad & Mom)`;
    } else {
        teamEl.innerHTML = `Sons' Turn (Suryansh & Nilax)`;
    }
}

// Render Family Profiles
function renderFamily() {
    familyMembersListEl.innerHTML = "";
    state.members.forEach((member, index) => {
        // Find assigned tasks count
        const memberTasks = state.chores.filter(c => c.assignee === index);
        const completedCount = memberTasks.filter(c => c.completed).length;
        
        // Next level XP details (simple level curve: Level 1 starts at 0, goes to 100 XP. Each lvl is 100 XP increment)
        const currentLevel = Math.floor(member.xp / 100) + 1;
        const currentLevelXP = member.xp % 100;
        
        const isActiveTeam = getActiveMemberIndices().includes(index);
        
        const avatarHTML = member.photo
            ? `<img src="${member.photo}" class="member-photo" alt="${member.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
               <span class="member-emoji-fallback" style="display:none">${member.avatar}</span>`
            : `<span class="member-emoji-fallback">${member.avatar}</span>`;

        const card = document.createElement("div");
        card.className = `member-card ${!isActiveTeam ? 'off-duty' : ''}`;
        card.innerHTML = `
            <div class="member-card-header">
                <div class="member-info">
                    <div class="member-avatar">${avatarHTML}</div>
                    <div class="member-details">
                        <h4>${member.name}</h4>
                        <span class="member-role">${member.role}</span>
                    </div>
                </div>
                <button class="member-edit-btn" onclick="openEditMemberModal(${index})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
            </div>
            
            <div class="member-level-container">
                <div class="member-xp-info">
                    <span class="member-xp-label">Level ${currentLevel}</span>
                    <span class="member-xp-val">${currentLevelXP}/100 XP</span>
                </div>
                <div class="progress-bar-container mt-1">
                    <div class="progress-bar-fill" style="width: ${currentLevelXP}%; background: linear-gradient(to right, var(--color-accent), var(--color-primary))"></div>
                </div>
            </div>
            
            <div class="member-badges">
                ${isActiveTeam 
                    ? `<span class="badge-pill active-duty-badge">✨ Active Duty</span>` 
                    : `<span class="badge-pill off-duty-badge">🌴 Week Off</span>`}
                <span class="badge-pill">🧹 Level ${currentLevel}</span>
                ${completedCount > 0 ? `<span class="badge-pill" style="background: rgba(0, 255, 135, 0.1); border-color: rgba(0, 255, 135, 0.2); color: var(--color-success)">✨ Active (${completedCount} done)</span>` : ''}
                ${member.badges.map(b => `<span class="badge-pill">${b}</span>`).join('')}
            </div>
        `;
        familyMembersListEl.appendChild(card);
    });
    
    // Update suggestion sender list
    const suggestionMemberSelect = document.getElementById("suggestion-member");
    if (suggestionMemberSelect) {
        const currentValue = suggestionMemberSelect.value;
        suggestionMemberSelect.innerHTML = `<option value="" disabled selected>Who is sending?</option>`;
        state.members.forEach((m) => {
            suggestionMemberSelect.innerHTML += `<option value="${m.name}">${m.avatar} ${m.name}</option>`;
        });
        if (currentValue) suggestionMemberSelect.value = currentValue;
    }
}

// Render Leaderboard
function renderLeaderboard() {
    leaderboardListEl.innerHTML = "";
    // Create sorted index array
    const sortedIndices = state.members
        .map((m, i) => ({ ...m, originalIndex: i }))
        .sort((a, b) => b.xp - a.xp);
        
    sortedIndices.forEach((member, rank) => {
        const item = document.createElement("div");
        item.className = `leader-item ${rank === 0 ? 'first-place' : ''}`;
        item.innerHTML = `
            <div class="leader-profile">
                <span class="rank-badge">${rank + 1}</span>
                <span class="leader-avatar">${member.avatar}</span>
                <span class="leader-name">${member.name}</span>
            </div>
            <span class="leader-score">${member.xp} XP</span>
        `;
        leaderboardListEl.appendChild(item);
    });
    
    // Update metric dashboard for top leader
    if (sortedIndices.length > 0 && sortedIndices[0].xp > 0) {
        activeCleanerEl.textContent = `${sortedIndices[0].avatar} ${sortedIndices[0].name}`;
    } else {
        activeCleanerEl.textContent = "Nobody Yet";
    }
}

// Render Chores Grid
function renderChores() {
    choreListEl.innerHTML = "";
    
    // Filter tasks
    const filtered = state.chores.filter(chore => {
        const matchesDay = chore.day === state.currentDay;
        const matchesFilter = state.currentFilter === "all" || chore.zone === state.currentFilter;
        return matchesDay && matchesFilter;
    });
    
    if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "text-center text-secondary py-5";
        empty.innerHTML = `
            <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">🛀</div>
            <p>No chores found in this zone for ${state.currentDay}. All clean!</p>
        `;
        choreListEl.appendChild(empty);
        return;
    }
    
    filtered.forEach(chore => {
        const item = document.createElement("div");
        item.className = `chore-item ${chore.completed ? 'completed' : ''}`;
        
        // Find assignee details
        const assignee = state.members[chore.assignee];
        const assigneeHTML = assignee 
            ? `<div class="assignee-display">
                <span class="assignee-avatar">${assignee.avatar}</span>
                <span class="assignee-name">${assignee.name}</span>
               </div>`
            : `<div class="assignee-display" style="border-style: dashed; opacity: 0.65; cursor: pointer;" onclick="openQuickAssignModal('${chore.id}')">
                <span class="assignee-avatar">❓</span>
                <span class="assignee-name" style="color: var(--text-muted)">Unassigned</span>
               </div>`;
               
        item.innerHTML = `
            <div class="chore-left">
                <label class="chore-checkbox-container">
                    <input type="checkbox" ${chore.completed ? 'checked' : ''} onchange="toggleChoreStatus('${chore.id}', this.checked)">
                    <span class="custom-checkmark"></span>
                </label>
                <div class="chore-meta">
                    <span class="chore-title-text">${chore.name}</span>
                    <div class="chore-sub">
                        <span class="zone-tag">${getZoneEmoji(chore.zone)} ${chore.zone.toUpperCase()}</span>
                        <span class="xp-tag">+ ${chore.xp} XP</span>
                    </div>
                </div>
            </div>
            <div class="chore-right">
                ${assigneeHTML}
                <button class="chore-delete-btn" onclick="deleteChore('${chore.id}')" title="Delete chore">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        `;
        choreListEl.appendChild(item);
    });
}

function getZoneEmoji(zone) {
    switch (zone) {
        case "toilet": return "🚽";
        case "shower": return "🚿";
        case "sink": return "🚰";
        case "floor": return "🧹";
        default: return "🪣";
    }
}

// Render Metrics & Progress
function renderMetrics() {
    const totalChores = state.chores.length;
    const completedChores = state.chores.filter(c => c.completed).length;
    const percent = totalChores > 0 ? Math.round((completedChores / totalChores) * 100) : 0;
    
    globalProgressTextEl.textContent = `${percent}%`;
    globalProgressBarEl.style.width = `${percent}%`;
    
    // Saturday metrics
    const satTotal = state.chores.filter(c => c.day === "Saturday").length;
    const satDone = state.chores.filter(c => c.day === "Saturday" && c.completed).length;
    satStatusBadgeEl.textContent = `${satDone}/${satTotal}`;
    
    // Sunday metrics
    const sunTotal = state.chores.filter(c => c.day === "Sunday").length;
    const sunDone = state.chores.filter(c => c.day === "Sunday" && c.completed).length;
    sunStatusBadgeEl.textContent = `${sunDone}/${sunTotal}`;
}

// Toggle completion status of chore
window.toggleChoreStatus = function(choreId, completed) {
    const chore = state.chores.find(c => c.id === choreId);
    if (!chore) return;
    
    chore.completed = completed;
    
    // Adjust points to assignee
    const assigneeIdx = chore.assignee;
    if (assigneeIdx >= 0 && assigneeIdx < state.members.length) {
        if (completed) {
            state.members[assigneeIdx].xp += chore.xp;
            
            // Check for level ups or new badges
            checkMemberMilestones(assigneeIdx);
            playSound('success');
            
            // If all chores in this zone are now completed, launch confetti
            const zoneChores = state.chores.filter(c => c.zone === chore.zone && c.day === chore.day);
            const allZoneDone = zoneChores.every(c => c.completed);
            if (allZoneDone) {
                launchConfetti();
            }
        } else {
            // Subtract points (minimum 0)
            state.members[assigneeIdx].xp = Math.max(0, state.members[assigneeIdx].xp - chore.xp);
        }
    }
    
    saveState();
    renderAll();
};

function checkMemberMilestones(memberIdx) {
    const member = state.members[memberIdx];
    const completedTasks = state.chores.filter(c => c.assignee === memberIdx && c.completed);
    
    // Award special badges
    if (completedTasks.length >= 3 && !member.badges.includes("Sanitizer")) {
        member.badges.push("Sanitizer");
    }
    if (completedTasks.some(c => c.zone === "toilet") && !member.badges.includes("Toilet Titan")) {
        member.badges.push("Toilet Titan");
    }
    if (completedTasks.some(c => c.zone === "shower" && c.xp >= 30) && !member.badges.includes("Deep Scrubber")) {
        member.badges.push("Deep Scrubber");
    }
}

// Delete a chore
window.deleteChore = function(choreId) {
    if (confirm("Are you sure you want to delete this chore?")) {
        state.chores = state.chores.filter(c => c.id !== choreId);
        saveState();
        renderAll();
    }
};

// Quick Assign from chore row
window.openQuickAssignModal = function(choreId) {
    openRotatorModal();
    // Select the task in the rotator select list
    const selectEl = document.getElementById("rotate-task-select");
    selectEl.value = choreId;
};

// Modal Operations: Edit Member
let editingMemberIndex = -1;
window.openEditMemberModal = function(index) {
    editingMemberIndex = index;
    const member = state.members[index];
    
    document.getElementById("edit-member-index").value = index;
    document.getElementById("edit-member-name").value = member.name;
    
    // Select the correct avatar
    const avatars = document.querySelectorAll(".avatar-opt");
    avatars.forEach(opt => {
        if (opt.dataset.avatar === member.avatar) {
            opt.classList.add("selected");
        } else {
            opt.classList.remove("selected");
        }
        
        // Add click listener
        opt.onclick = () => {
            avatars.forEach(o => o.classList.remove("selected"));
            opt.classList.add("selected");
        };
    });
    
    document.getElementById("edit-member-modal").classList.add("active");
};

function saveMemberChanges() {
    const index = parseInt(document.getElementById("edit-member-index").value);
    const name = document.getElementById("edit-member-name").value.trim();
    const selectedAvatarOpt = document.querySelector(".avatar-opt.selected");
    
    if (!name) {
        alert("Please enter a family member name!");
        return;
    }
    
    const avatar = selectedAvatarOpt ? selectedAvatarOpt.dataset.avatar : "👦";
    
    state.members[index].name = name;
    state.members[index].avatar = avatar;
    
    document.getElementById("edit-member-modal").classList.remove("active");
    saveState();
    renderAll();
}

// Modal Operations: Add Task
function openAddTaskModal() {
    // Populate Assignee Select
    const assigneeSelect = document.getElementById("new-task-assignee");
    assigneeSelect.innerHTML = `<option value="-1">Auto-Assign Later</option>`;
    const activeIndices = getActiveMemberIndices();
    activeIndices.forEach(idx => {
        const m = state.members[idx];
        assigneeSelect.innerHTML += `<option value="${idx}">${m.avatar} ${m.name}</option>`;
    });
    
    // Reset Form
    document.getElementById("new-task-name").value = "";
    document.getElementById("new-task-zone").value = "toilet";
    document.getElementById("new-task-day").value = state.currentDay;
    document.getElementById("new-task-xp").value = "20";
    
    document.getElementById("add-task-modal").classList.add("active");
}

function saveNewTask() {
    const name = document.getElementById("new-task-name").value.trim();
    const zone = document.getElementById("new-task-zone").value;
    const day = document.getElementById("new-task-day").value;
    const xp = parseInt(document.getElementById("new-task-xp").value);
    const assignee = parseInt(document.getElementById("new-task-assignee").value);
    
    if (!name) {
        alert("Please specify a chore description.");
        return;
    }
    
    const newTask = {
        id: "custom-" + Date.now(),
        name,
        zone,
        xp,
        day,
        assignee,
        completed: false
    };
    
    state.chores.push(newTask);
    document.getElementById("add-task-modal").classList.remove("active");
    saveState();
    renderAll();
}

// Modal Operations: Rotator Wheel
let wheelAngle = 0;
let isSpinning = false;
let canvasWheelContext = null;

function openRotatorModal() {
    // Populate pending chores
    const select = document.getElementById("rotate-task-select");
    select.innerHTML = "";
    
    const pending = state.chores.filter(c => c.assignee === -1 || !c.completed);
    if (pending.length === 0) {
        select.innerHTML = `<option value="">-- No Chores to Assign --</option>`;
        document.getElementById("spin-wheel-btn").disabled = true;
    } else {
        pending.forEach(c => {
            select.innerHTML += `<option value="${c.id}">[${c.day.substring(0,3)}] ${c.name} (${c.xp} XP)</option>`;
        });
        document.getElementById("spin-wheel-btn").disabled = false;
    }
    
    document.getElementById("spin-result-box").innerHTML = "Select a chore, then click SPIN to allocate!";
    document.getElementById("rotator-modal").classList.add("active");
    
    // Draw initial wheel state
    setTimeout(drawWheel, 100);
}

function drawWheel() {
    const canvas = document.getElementById("wheel-canvas");
    if (!canvas) return;
    
    canvasWheelContext = canvas.getContext("2d");
    const ctx = canvasWheelContext;
    const cw = canvas.width;
    const ch = canvas.height;
    const cx = cw / 2;
    const cy = ch / 2;
    const radius = Math.min(cx, cy) - 10;
    
    ctx.clearRect(0, 0, cw, ch);
    
    const activeIndices = getActiveMemberIndices();
    const numSlices = activeIndices.length;
    const sliceAngle = (Math.PI * 2) / numSlices;
    
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngle);
    
    for (let i = 0; i < numSlices; i++) {
        const memberIdx = activeIndices[i];
        const start = i * sliceAngle;
        const end = start + sliceAngle;
        
        // Draw Slice background
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = MEMBER_COLORS[memberIdx % MEMBER_COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#0f1424";
        ctx.stroke();
        
        // Draw text labels
        ctx.save();
        ctx.rotate(start + sliceAngle / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = "#070a13";
        ctx.font = "bold 14px 'Outfit', sans-serif";
        ctx.fillText(`${state.members[memberIdx].avatar} ${state.members[memberIdx].name}`, radius - 25, 5);
        ctx.restore();
    }
    ctx.restore();
    
    // Inner hub cap
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = "#0f1424";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = varColorToHex('--color-primary');
    ctx.stroke();
}

function varColorToHex(varName) {
    if (varName === '--color-primary') return "#00e5ff";
    return "#ffffff";
}

function spinChoreWheel() {
    if (isSpinning) return;
    
    const choreId = document.getElementById("rotate-task-select").value;
    if (!choreId) {
        alert("Please select a chore first!");
        return;
    }
    
    initAudio();
    isSpinning = true;
    
    const spinDuration = 3500; // ms
    const startTime = performance.now();
    const startAngle = wheelAngle;
    // Spin at least 5 full rotations + random angle
    const targetSpins = 5 + Math.random() * 5;
    const endAngle = startAngle + targetSpins * Math.PI * 2;
    
    let lastTickAngle = 0;
    
    function animateSpin(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / spinDuration, 1);
        
        // Ease out quadratic
        const ease = 1 - Math.pow(1 - progress, 3);
        
        wheelAngle = startAngle + (endAngle - startAngle) * ease;
        drawWheel();
        
        // Play tick sounds as it passes slices
        const activeIndices = getActiveMemberIndices();
        const numSlices = activeIndices.length;
        const currentSliceProgress = Math.floor((wheelAngle * numSlices) / (Math.PI * 2));
        if (currentSliceProgress !== lastTickAngle) {
            playSound('spin');
            lastTickAngle = currentSliceProgress;
        }
        
        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            isSpinning = false;
            
            // Calculate landed member
            const activeIndices = getActiveMemberIndices();
            const numSlices = activeIndices.length;
            const sliceAngle = (Math.PI * 2) / numSlices;
            
            let landedAngle = (3 * Math.PI / 2 - wheelAngle) % (Math.PI * 2);
            if (landedAngle < 0) landedAngle += Math.PI * 2;
            
            const landedSlice = Math.floor(landedAngle / sliceAngle) % numSlices;
            const landedIdx = activeIndices[landedSlice];
            const winner = state.members[landedIdx];
            
            // Assign Chore
            const chore = state.chores.find(c => c.id === choreId);
            chore.assignee = landedIdx;
            
            // Result update
            document.getElementById("spin-result-box").innerHTML = `
                <div style="font-size:1.8rem; margin-bottom: 0.25rem;">${winner.avatar}</div>
                <div>Assigned to <strong style="color:${MEMBER_COLORS[landedIdx]}">${winner.name}</strong>!</div>
                <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:0.25rem;">${chore.name} (+${chore.xp} XP)</div>
            `;
            
            playSound('success');
            saveState();
            renderAll();
            
            // Reload select list
            setTimeout(openRotatorModal, 1500);
        }
    }
    
    requestAnimationFrame(animateSpin);
}

function autoAssignAll() {
    const unassigned = state.chores.filter(c => c.assignee === -1 || !c.completed);
    if (unassigned.length === 0) {
        alert("All chores are already assigned!");
        return;
    }
    
    const activeIndices = getActiveMemberIndices();
    
    unassigned.forEach(c => {
        // Distribute fairly to active members only
        const counts = activeIndices.map(idx => {
            return {
                idx,
                count: state.chores.filter(chore => chore.assignee === idx).length
            };
        });
        
        counts.sort((a, b) => a.count - b.count);
        c.assignee = counts[0].idx;
    });
    
    saveState();
    renderAll();
    openRotatorModal(); // refresh list
    
    document.getElementById("spin-result-box").textContent = "Successfully auto-distributed all chores fairly to active members!";
    playSound('success');
}

// Modal Operations: Settings, Rewards & Config
function openSettingsModal() {
    renderRewards();
    document.getElementById("settings-modal").classList.add("active");
}

function renderRewards() {
    const container = document.getElementById("rewards-list");
    container.innerHTML = "";
    
    state.rewards.forEach((r, idx) => {
        const card = document.createElement("div");
        card.className = "reward-card";
        card.innerHTML = `
            <h5>${r.title}</h5>
            <div class="reward-meta">
                <span class="reward-cost">${r.cost} XP</span>
                <button class="reward-btn" onclick="claimReward(${idx})">Claim</button>
            </div>
        `;
        container.appendChild(card);
    });
}

window.claimReward = function(rewardIdx) {
    const reward = state.rewards[rewardIdx];
    
    // Choose who wants to claim
    const claimers = state.members.filter(m => m.xp >= reward.cost);
    if (claimers.length === 0) {
        alert("No family member has enough XP to claim this reward yet!");
        return;
    }
    
    // Prompt choice
    let promptMsg = `Who wants to claim "${reward.title}" for ${reward.cost} XP?\n`;
    claimers.forEach((c, idx) => {
        promptMsg += `${idx + 1}. ${c.name} (${c.xp} XP available)\n`;
    });
    
    const choice = prompt(promptMsg);
    if (choice === null) return;
    
    const choiceIdx = parseInt(choice) - 1;
    if (choiceIdx >= 0 && choiceIdx < claimers.length) {
        const member = state.members.find(m => m.name === claimers[choiceIdx].name);
        member.xp -= reward.cost;
        
        alert(`Congratulations ${member.name}! You claimed: "${reward.title}".`);
        launchConfetti();
        playSound('success');
        
        saveState();
        renderAll();
        renderRewards();
    } else {
        alert("Invalid selection!");
    }
};

function addNewReward() {
    const title = document.getElementById("new-reward-title").value.trim();
    const cost = parseInt(document.getElementById("new-reward-cost").value);
    
    if (!title || isNaN(cost) || cost <= 0) {
        alert("Please enter a valid reward title and point cost.");
        return;
    }
    
    state.rewards.push({ title, cost });
    document.getElementById("new-reward-title").value = "";
    document.getElementById("new-reward-cost").value = "";
    
    saveState();
    renderRewards();
}

function resetProgress() {
    if (confirm("Warning: This will set all chore completions to 0% and clear point values for the weekend. Family member profiles will remain. Proceed?")) {
        state.chores.forEach(c => {
            c.completed = false;
        });
        state.members.forEach(m => {
            m.xp = 0;
            m.badges = [];
        });
        saveState();
        renderAll();
        document.getElementById("settings-modal").classList.remove("active");
        alert("Weekend progress has been reset!");
    }
}

function factoryReset() {
    if (confirm("Are you absolutely sure you want to restore factory defaults? This wipes all customized profiles, tasks, and history.")) {
        setupDefaults();
        renderAll();
        document.getElementById("settings-modal").classList.remove("active");
        alert("Application factory reset complete!");
    }
}

// Cleaning Timers logic
function setupCleaningTimers() {
    setupTimer('toilet', 10 * 60); // 10 mins
    setupTimer('shower', 5 * 60);  // 5 mins
}

function setupTimer(type, defaultSeconds) {
    let secondsLeft = defaultSeconds;
    let timerId = null;
    
    const clockEl = document.getElementById(`${type}-timer-clock`);
    const fillEl = document.getElementById(`${type}-timer-fill`);
    const startBtn = document.getElementById(`${type}-timer-start-btn`);
    const resetBtn = document.getElementById(`${type}-timer-reset-btn`);
    
    function updateDisplay() {
        const mins = Math.floor(secondsLeft / 60);
        const secs = secondsLeft % 60;
        clockEl.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        
        const pct = (secondsLeft / defaultSeconds) * 100;
        fillEl.style.width = `${pct}%`;
    }
    
    startBtn.addEventListener("click", () => {
        initAudio();
        if (timerId) {
            // Pause
            clearInterval(timerId);
            timerId = null;
            startBtn.textContent = "Resume";
            startBtn.classList.remove("btn-warning");
            startBtn.classList.add("btn-success");
            resetBtn.disabled = false;
        } else {
            // Start
            startBtn.textContent = "Pause";
            startBtn.classList.remove("btn-success");
            startBtn.classList.add("btn-warning");
            resetBtn.disabled = false;
            
            timerId = setInterval(() => {
                secondsLeft--;
                updateDisplay();
                
                if (secondsLeft <= 0) {
                    clearInterval(timerId);
                    timerId = null;
                    playSound('alarm');
                    alert(`⏰ Timer complete: Your ${type === 'toilet' ? 'toilet cleaner' : 'shower grout'} soak time is finished!`);
                    
                    // Reset
                    secondsLeft = defaultSeconds;
                    startBtn.textContent = "Start";
                    startBtn.classList.remove("btn-warning");
                    startBtn.classList.add("btn-success");
                    resetBtn.disabled = true;
                    updateDisplay();
                }
            }, 1000);
        }
    });
    
    resetBtn.addEventListener("click", () => {
        clearInterval(timerId);
        timerId = null;
        secondsLeft = defaultSeconds;
        startBtn.textContent = "Start";
        startBtn.classList.remove("btn-warning");
        startBtn.classList.add("btn-success");
        resetBtn.disabled = true;
        updateDisplay();
    });
}
