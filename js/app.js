// Application state
let editingWorkoutId = null;
let selectedWorkoutId = null;

// DOM elements
const workoutForm = document.getElementById("workout-form");
const sportInput = document.getElementById("sport");
const dateInput = document.getElementById("workout-date");
const durationInput = document.getElementById("duration");
const distanceInput = document.getElementById("distance");
const notesInput = document.getElementById("notes");
const sportFilter = document.getElementById("sport-filter");

// Online and offline status
function updateConnectionStatus() {
    const status = document.getElementById("connection-status");
    const statusText = document.getElementById("status-text");

    status.classList.toggle("online", navigator.onLine);
    status.classList.toggle("offline", !navigator.onLine);

    statusText.textContent = navigator.onLine
        ? "Online"
        : "Offline";
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

// Application navigation
function showView(viewName) {
    document.querySelectorAll(".view").forEach(view => {
        view.classList.remove("active-view");
    });

    document.getElementById(`${viewName}-view`)
        .classList.add("active-view");

    const activeNav = ["add-workout", "details"].includes(viewName)
        ? "workouts"
        : viewName;

    document.querySelectorAll(".nav-item").forEach(item => {
        const isActive = item.dataset.view === activeNav;

        item.classList.toggle("active", isActive);

        if (isActive) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    if (viewName === "dashboard") {
        renderDashboard();
    }

    if (viewName === "workouts") {
        renderWorkoutList();
    }

    window.scrollTo(0, 0);
}

// Navigation buttons
document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
        showView(item.dataset.view);
    });
});

// Set today's date
function setDefaultDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}

// Update distance field depending on sport
function updateDistanceField() {
    const sport = sportInput.value;
    const distanceGroup = document.getElementById("distance-group");
    const distanceLabel = document.getElementById("distance-label");

    if (sport === "gym") {
        distanceGroup.style.display = "none";
        distanceInput.disabled = true;
        distanceInput.required = false;
        return;
    }

    distanceGroup.style.display = "";
    distanceInput.disabled = false;
    distanceInput.required = true;

    if (sport === "swimming") {
        distanceLabel.textContent = "Distance (m)";
        distanceInput.step = "1";
        distanceInput.placeholder = "e.g. 1500";
    } else {
        distanceLabel.textContent = "Distance (km)";
        distanceInput.step = "0.01";
        distanceInput.placeholder = "e.g. 5";
    }
}

sportInput.addEventListener("change", () => {
    distanceInput.value = "";
    updateDistanceField();
});

// Open empty workout form
function openAddWorkout() {
    editingWorkoutId = null;

    workoutForm.reset();
    setDefaultDate();
    updateDistanceField();

    document.getElementById("workout-form-title")
        .textContent = "Add Workout";

    document.getElementById("save-workout-btn")
        .textContent = "Save Workout";

    showView("add-workout");
}

// Open workout form for editing
function openEditWorkout(id) {
    const workout = getWorkoutById(id);

    if (!workout) {
        return;
    }

    editingWorkoutId = id;

    sportInput.value = workout.sport;
    dateInput.value = workout.date;
    durationInput.value = workout.duration;
    distanceInput.value = workout.distance;
    notesInput.value = workout.notes;

    updateDistanceField();

    document.getElementById("workout-form-title")
        .textContent = "Edit Workout";

    document.getElementById("save-workout-btn")
        .textContent = "Update Workout";

    showView("add-workout");
}

// Save or update workout
workoutForm.addEventListener("submit", event => {
    event.preventDefault();

    const data = {
        sport: sportInput.value,
        date: dateInput.value,
        duration: Number(durationInput.value),
        distance: Number(distanceInput.value || 0),
        notes: notesInput.value.trim()
    };

    if (data.duration <= 0) {
        alert("Please enter a valid workout duration.");
        return;
    }

    if (editingWorkoutId) {
        updateWorkout(editingWorkoutId, data);
    } else {
        createWorkout(data);
    }

    editingWorkoutId = null;
    workoutForm.reset();
    sportFilter.value = "all";

    showView("workouts");
});

// Format date
function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
        "en-GB",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}

// Protect user-generated text when rendering HTML
function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

// Generate workout card
function createWorkoutCard(workout) {
    const sport = SPORT_TYPES[workout.sport];

    const card = document.createElement("button");

    card.type = "button";
    card.className = "workout-card";

    card.innerHTML = `
        <div class="workout-icon">${sport.icon}</div>

        <div class="workout-info">
            <h3>${sport.name}</h3>
            <p>${formatDate(workout.date)}</p>
        </div>

        <div class="workout-metrics">
            <strong>${formatDuration(workout.duration)}</strong>
            <span>${formatDistance(workout)}</span>
        </div>

        <span class="workout-arrow">›</span>
    `;

    card.addEventListener("click", () => {
        openWorkoutDetails(workout.id);
    });

    return card;
}

// Render workout history
function renderWorkoutList() {
    const container = document.getElementById("workout-list");
    const filteredWorkouts = filterWorkouts(sportFilter.value);

    container.innerHTML = "";

    if (filteredWorkouts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No workouts found.</p>
                <p>Add a workout to start tracking your training.</p>
            </div>
        `;
        return;
    }

    filteredWorkouts.forEach(workout => {
        container.appendChild(createWorkoutCard(workout));
    });
}

// Render workout details
function openWorkoutDetails(id) {
    const workout = getWorkoutById(id);

    if (!workout) {
        return;
    }

    selectedWorkoutId = id;

    const sport = SPORT_TYPES[workout.sport];
    const container = document.getElementById("workout-details");

    container.innerHTML = `
        <div class="detail-card">

            <div class="detail-header">
                <span class="detail-icon">${sport.icon}</span>
                <h2>${sport.name}</h2>
                <p>${formatDate(workout.date)}</p>
            </div>

            <div class="detail-metrics">
                <div class="detail-metric">
                    <span>Duration</span>
                    <strong>
                        ${formatDuration(workout.duration)}
                    </strong>
                </div>

                <div class="detail-metric">
                    <span>Distance</span>
                    <strong>
                        ${formatDistance(workout)}
                    </strong>
                </div>
            </div>

            <div class="workout-notes">
                <h3>Notes</h3>
                <p>${escapeHTML(workout.notes || "No notes added.")}</p>
            </div>

            <div class="detail-actions">
                <button type="button"
                    class="primary-button"
                    id="edit-workout-btn">
                    Edit Workout
                </button>

                <button type="button"
                    class="danger-button"
                    id="delete-workout-btn">
                    Delete Workout
                </button>
            </div>

        </div>
    `;

    document.getElementById("edit-workout-btn")
        .addEventListener("click", () => {
            openEditWorkout(id);
        });

    document.getElementById("delete-workout-btn")
        .addEventListener("click", () => {
            const confirmed = confirm(
                "Are you sure you want to delete this workout?"
            );

            if (confirmed) {
                deleteWorkout(id);
                selectedWorkoutId = null;
                showView("workouts");
            }
        });

    showView("details");
}

// Render dashboard
function renderDashboard() {
    const allWorkouts = getAllWorkouts();

    // Find the start of the current week (Monday)
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);

    const day = weekStart.getDay();
    const offset = (day + 6) % 7;

    weekStart.setDate(weekStart.getDate() - offset);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weeklyWorkouts = allWorkouts.filter(workout => {
        const date = new Date(`${workout.date}T00:00:00`);

        return date >= weekStart && date < weekEnd;
    });

    const totalDuration = weeklyWorkouts.reduce(
        (total, workout) => total + workout.duration, 0
    );

    const totalDistance = weeklyWorkouts
        .filter(workout =>
            ["running", "cycling"].includes(workout.sport)
        )
        .reduce((total, workout) => total + workout.distance, 0);

    const totalSwimming = weeklyWorkouts
        .filter(workout => workout.sport === "swimming")
        .reduce((total, workout) => total + workout.distance, 0);

    document.getElementById("total-workouts")
        .textContent = weeklyWorkouts.length;

    document.getElementById("total-duration")
        .textContent = formatDuration(totalDuration);

    document.getElementById("total-distance")
        .textContent = `${Number(totalDistance.toFixed(2))} km`;

    document.getElementById("total-swimming")
        .textContent = `${totalSwimming} m`;

    const recentContainer = document.getElementById("recent-workouts");

    recentContainer.innerHTML = "";

    if (allWorkouts.length === 0) {
        recentContainer.innerHTML = `
            <div class="empty-state">
                <p>No workouts recorded yet.</p>
            </div>
        `;
        return;
    }

    allWorkouts.slice(0, 3).forEach(workout => {
        recentContainer.appendChild(createWorkoutCard(workout));
    });
}

// Event listeners
document.getElementById("add-workout-btn")
    .addEventListener("click", openAddWorkout);

document.getElementById("history-add-btn")
    .addEventListener("click", openAddWorkout);

document.getElementById("cancel-workout-btn")
    .addEventListener("click", () => {
        editingWorkoutId = null;
        showView("workouts");
    });

document.getElementById("back-to-history-btn")
    .addEventListener("click", () => {
        showView("workouts");
    });

sportFilter.addEventListener("change", renderWorkoutList);

// Initialize application
function initializeApp() {
    updateConnectionStatus();
    setDefaultDate();
    updateDistanceField();
    showView("dashboard");

    console.log("TriTrack initialized successfully.");
}

initializeApp();
