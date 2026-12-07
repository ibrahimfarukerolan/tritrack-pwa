
// Temporary workout storage
let workouts = [];

// Supported sport types
const SPORT_TYPES = {
    running: {
        name: "Running",
        icon: "🏃",
        unit: "km"
    },
    cycling: {
        name: "Cycling",
        icon: "🚴",
        unit: "km"
    },
    swimming: {
        name: "Swimming",
        icon: "🏊",
        unit: "m"
    },
    gym: {
        name: "Gym",
        icon: "🏋️",
        unit: null
    }
};

// CREATE — Add a new workout
function createWorkout(data) {
    const workout = {
        id: crypto.randomUUID(),
        sport: data.sport,
        date: data.date,
        duration: Number(data.duration),
        distance: data.sport === "gym"
            ? 0
            : Number(data.distance || 0),
        notes: data.notes || "",
        createdAt: new Date().toISOString(),
        updatedAt: null
    };

    workouts.push(workout);

    return workout;
}

// READ — Get all workouts
function getAllWorkouts() {
    return [...workouts].sort((a, b) => {
        return b.date.localeCompare(a.date)
            || b.createdAt.localeCompare(a.createdAt);
    });
}

// READ — Get a specific workout
function getWorkoutById(id) {
    return workouts.find(workout => workout.id === id);
}

// UPDATE — Edit an existing workout
function updateWorkout(id, data) {
    const workout = getWorkoutById(id);

    if (!workout) {
        return null;
    }

    workout.sport = data.sport;
    workout.date = data.date;
    workout.duration = Number(data.duration);
    workout.distance = data.sport === "gym"
        ? 0
        : Number(data.distance || 0);
    workout.notes = data.notes || "";
    workout.updatedAt = new Date().toISOString();

    return workout;
}

// DELETE — Remove a workout
function deleteWorkout(id) {
    const index = workouts.findIndex(
        workout => workout.id === id
    );

    if (index === -1) {
        return false;
    }

    workouts.splice(index, 1);

    return true;
}

// FILTER — Get workouts by sport
function filterWorkouts(sport) {
    if (sport === "all") {
        return getAllWorkouts();
    }

    return getAllWorkouts().filter(
        workout => workout.sport === sport
    );
}
// Format workout duration
function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${remainingMinutes} min`;
    }

    if (remainingMinutes === 0) {
        return `${hours} h`;
    }

    return `${hours} h ${remainingMinutes} min`;
}

// Format workout distance
function formatDistance(workout) {
    if (workout.sport === "gym") {
        return "—";
    }

    const unit = SPORT_TYPES[workout.sport].unit;

    return `${workout.distance} ${unit}`;
}
