// =================================
// TRITRACK WORKOUT MANAGEMENT
// =================================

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

// CREATE
async function createWorkout(data) {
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

    await dbAddWorkout(workout);

    return workout;
}

// SORT
function sortWorkouts(workouts) {
    return [...workouts].sort((a, b) => {
        return b.date.localeCompare(a.date)
            || b.createdAt.localeCompare(a.createdAt);
    });
}

// READ ALL
async function getAllWorkouts() {
    const workouts = await dbGetAllWorkouts();

    return sortWorkouts(workouts);
}

// READ BY ID
async function getWorkoutById(id) {
    return await dbGetWorkoutById(id);
}

// UPDATE
async function updateWorkout(id, data) {
    const workout = await getWorkoutById(id);

    if (!workout) {
        return null;
    }

    const updatedWorkout = {
        ...workout,
        sport: data.sport,
        date: data.date,
        duration: Number(data.duration),
        distance: data.sport === "gym"
            ? 0
            : Number(data.distance || 0),
        notes: data.notes || "",
        updatedAt: new Date().toISOString()
    };

    await dbUpdateWorkout(updatedWorkout);

    return updatedWorkout;
}

// DELETE
async function deleteWorkout(id) {
    const workout = await getWorkoutById(id);

    if (!workout) {
        return false;
    }

    await dbDeleteWorkout(id);

    return true;
}

// FILTER
async function filterWorkouts(sport) {
    if (sport === "all") {
        return await getAllWorkouts();
    }

    const workouts = await dbGetWorkoutsBySport(sport);

    return sortWorkouts(workouts);
}

// FORMAT DURATION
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

// FORMAT DISTANCE
function formatDistance(workout) {
    if (workout.sport === "gym") {
        return "—";
    }

    const unit = SPORT_TYPES[workout.sport].unit;

    return `${workout.distance} ${unit}`;
}
