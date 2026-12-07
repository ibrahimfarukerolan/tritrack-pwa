// =================================
// TRITRACK APPLICATION
// =================================

// Application state
let editingWorkoutId = null;
let selectedWorkoutId = null;
let isSaving = false;
let navigationVersion = 0;

// DOM elements
const workoutForm = document.getElementById("workout-form");
const sportInput = document.getElementById("sport");
const dateInput = document.getElementById("workout-date");
const durationInput = document.getElementById("duration");
const distanceInput = document.getElementById("distance");
const notesInput = document.getElementById("notes");
const sportFilter = document.getElementById("sport-filter");
const saveButton = document.getElementById("save-workout-btn");

// =================================
// ERROR HANDLING
// =================================

function handleError(message, error) {
    console.error(message, error);
    alert(message);
}

// =================================
// CONNECTION STATUS
// =================================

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

// =================================
// APPLICATION NAVIGATION
// =================================

async function showView(viewName) {
    const version = ++navigationVersion;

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

    window.scrollTo(0, 0);

    try {
        if (viewName === "dashboard") {
            await renderDashboard(version);
        }

        if (viewName === "workouts") {
            await renderWorkoutList(version);
        }
    } catch (error) {
        handleError("Unable to load application data.", error);
    }
}

// Navigation buttons
document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
        showView(item.dataset.view);
    });
});

// =================================
// WORKOUT FORM
// =================================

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

    const distanceGroup =
        document.getElementById("distance-group");

    const distanceLabel =
        document.getElementById("distance-label");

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

    saveButton.textContent = "Save Workout";

    showView("add-workout");
}

// Open workout form for editing
async function openEditWorkout(id) {
    const version = ++navigationVersion;

    try {
        const workout = await getWorkoutById(id);

        if (version !== navigationVersion) {
            return;
        }

        if (!workout) {
            alert("Workout not found.");
            await showView("workouts");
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

        saveButton.textContent = "Update Workout";

        await showView("add-workout");

    } catch (error) {
        handleError("Unable to load workout.", error);
    }
}

// Save or update workout
workoutForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving) {
        return;
    }

    const data = {
        sport: sportInput.value,
        date: dateInput.value,
        duration: Number(durationInput.value),
        distance: sportInput.value === "gym"
            ? 0
            : Number(distanceInput.value || 0),
        notes: notesInput.value.trim()
    };

    // Validate workout data
    if (!Object.hasOwn(SPORT_TYPES, data.sport)) {
        alert("Please select a valid sport.");
        return;
    }

    if (!data.date) {
        alert("Please select a workout date.");
        return;
    }

    if (!Number.isInteger(data.duration)
        || data.duration <= 0) {
        alert("Please enter a valid workout duration.");
        return;
    }

    if (!Number.isFinite(data.distance)
        || data.distance < 0) {
        alert("Please enter a valid distance.");
        return;
    }

    const workoutId = editingWorkoutId;
    const version = navigationVersion;

    isSaving = true;
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        if (workoutId) {
            const updated = await updateWorkout(workoutId, data);

            if (!updated) {
                throw new Error("Workout not found.");
            }
        } else {
            await createWorkout(data);
        }

        if (version === navigationVersion) {
            editingWorkoutId = null;
            workoutForm.reset();
            sportFilter.value = "all";

            await showView("workouts");
        }

    } catch (error) {
        handleError("Unable to save workout.", error);

    } finally {
        isSaving = false;
        saveButton.disabled = false;

        saveButton.textContent = editingWorkoutId
            ? "Update Workout"
            : "Save Workout";
    }
});

// =================================
// FORMATTING HELPERS
// =================================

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

// =================================
// WORKOUT CARDS
// =================================

function createWorkoutCard(workout) {
    const sport = SPORT_TYPES[workout.sport];

    const card = document.createElement("button");

    card.type = "button";
    card.className = "workout-card";

    card.innerHTML = `
        <div class="workout-icon">
            ${sport.icon}
        </div>

        <div class="workout-info">
            <h3>${sport.name}</h3>
            <p>${formatDate(workout.date)}</p>
        </div>

        <div class="workout-metrics">
            <strong>
                ${formatDuration(workout.duration)}
            </strong>

            <span>
                ${formatDistance(workout)}
            </span>
        </div>

        <span class="workout-arrow">›</span>
    `;

    card.addEventListener("click", () => {
        openWorkoutDetails(workout.id);
    });

    return card;
}

// =================================
// WORKOUT HISTORY
// =================================

async function renderWorkoutList(
    version = navigationVersion
) {
    const container =
        document.getElementById("workout-list");

    const selectedSport = sportFilter.value;

    const filteredWorkouts =
        await filterWorkouts(selectedSport);

    if (version !== navigationVersion
        || selectedSport !== sportFilter.value) {
        return;
    }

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
        container.appendChild(
            createWorkoutCard(workout)
        );
    });
}

// =================================
// WORKOUT DETAILS
// =================================

async function openWorkoutDetails(id) {
    const version = ++navigationVersion;

    try {
        const workout = await getWorkoutById(id);

        if (version !== navigationVersion) {
            return;
        }

        if (!workout) {
            alert("Workout not found.");
            await showView("workouts");
            return;
        }

        selectedWorkoutId = id;

        const sport = SPORT_TYPES[workout.sport];

        const container =
            document.getElementById("workout-details");

        container.innerHTML = `
            <div class="detail-card">

                <div class="detail-header">

                    <span class="detail-icon">
                        ${sport.icon}
                    </span>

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

                    <p>
                        ${escapeHTML(
                            workout.notes || "No notes added."
                        )}
                    </p>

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

        const deleteButton =
            document.getElementById("delete-workout-btn");

        deleteButton.addEventListener("click", async () => {
            const confirmed = confirm(
                "Are you sure you want to delete this workout?"
            );

            if (!confirmed) {
                return;
            }

            const deleteVersion = navigationVersion;

            deleteButton.disabled = true;

            try {
                await deleteWorkout(id);

                selectedWorkoutId = null;

                if (deleteVersion === navigationVersion) {
                    await showView("workouts");
                }

            } catch (error) {
                handleError(
                    "Unable to delete workout.",
                    error
                );

            } finally {
                deleteButton.disabled = false;
            }
        });

        await showView("details");

    } catch (error) {
        handleError("Unable to load workout details.", error);
    }
}

// =================================
// DASHBOARD
// =================================

async function renderDashboard(
    version = navigationVersion
) {
    const allWorkouts = await getAllWorkouts();

    if (version !== navigationVersion) {
        return;
    }

    // Find the start of the current week (Monday)
    const weekStart = new Date();

    weekStart.setHours(0, 0, 0, 0);

    const day = weekStart.getDay();
    const offset = (day + 6) % 7;

    weekStart.setDate(
        weekStart.getDate() - offset
    );

    const weekEnd = new Date(weekStart);

    weekEnd.setDate(
        weekEnd.getDate() + 7
    );

    // Filter workouts belonging to the current week
    const weeklyWorkouts = allWorkouts.filter(workout => {
        const date = new Date(
            `${workout.date}T00:00:00`
        );

        return date >= weekStart && date < weekEnd;
    });

    // Calculate total duration
    const totalDuration = weeklyWorkouts.reduce(
        (total, workout) => total + workout.duration,
        0
    );

    // Calculate running and cycling distance
    const totalDistance = weeklyWorkouts
        .filter(workout =>
            ["running", "cycling"].includes(workout.sport)
        )
        .reduce(
            (total, workout) => total + workout.distance,
            0
        );

    // Calculate swimming distance separately
    const totalSwimming = weeklyWorkouts
        .filter(workout =>
            workout.sport === "swimming"
        )
        .reduce(
            (total, workout) => total + workout.distance,
            0
        );

    // Update dashboard cards
    document.getElementById("total-workouts")
        .textContent = weeklyWorkouts.length;

    document.getElementById("total-duration")
        .textContent = formatDuration(totalDuration);

    document.getElementById("total-distance")
        .textContent = `${Number(totalDistance.toFixed(2))} km`;

    document.getElementById("total-swimming")
        .textContent = `${totalSwimming} m`;

    // Display recent workouts
    const recentContainer =
        document.getElementById("recent-workouts");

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
        recentContainer.appendChild(
            createWorkoutCard(workout)
        );
    });
}

// =================================
// EVENT LISTENERS
// =================================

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

sportFilter.addEventListener("change", async () => {
    try {
        await renderWorkoutList();
    } catch (error) {
        handleError("Unable to filter workouts.", error);
    }
});

// =================================
// APPLICATION INITIALIZATION
// =================================

async function initializeApp() {
    try {
        // Connect to IndexedDB
        await initDatabase();

        // Initialize application interface
        updateConnectionStatus();
        setDefaultDate();
        updateDistanceField();

        // Load saved workout data
        await showView("dashboard");

        console.log(
            "TriTrack initialized successfully with IndexedDB."
        );

    } catch (error) {
        handleError(
            "Unable to initialize TriTrack.",
            error
        );
    }
}

initializeApp();
