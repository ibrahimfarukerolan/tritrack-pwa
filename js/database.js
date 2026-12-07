// =================================
// TRITRACK INDEXEDDB DATABASE
// =================================

const DB_NAME = "TriTrackDB";
const DB_VERSION = 1;
const STORE_NAME = "workouts";

let database = null;

// Initialize the IndexedDB database
function initDatabase() {
    return new Promise((resolve, reject) => {

        if (database) {
            resolve(database);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        // Create or upgrade the database
        request.onupgradeneeded = event => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(STORE_NAME)) {

                const store = db.createObjectStore(
                    STORE_NAME,
                    { keyPath: "id" }
                );

                // Create indexes
                store.createIndex(
                    "sport",
                    "sport",
                    { unique: false }
                );

                store.createIndex(
                    "date",
                    "date",
                    { unique: false }
                );

                console.log("Workout object store created.");
            }
        };

        // Database opened successfully
        request.onsuccess = event => {
            database = event.target.result;

            database.onversionchange = () => {
                database.close();
                database = null;
            };

            console.log("TriTrack database connected.");

            resolve(database);
        };

        // Handle database errors
        request.onerror = () => {
            console.error(
                "Database connection failed:",
                request.error
            );

            reject(request.error);
        };
    });
}

// Execute a database transaction
async function executeTransaction(mode, operation) {

    const db = await initDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            mode
        );

        const store = transaction.objectStore(
            STORE_NAME
        );

        let request;

        try {
            request = operation(store);
        } catch (error) {
            transaction.abort();
            reject(error);
            return;
        }

        // Resolve only when the transaction is complete
        transaction.oncomplete = () => {
            resolve(request.result);
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(
                transaction.error ||
                new Error("Transaction aborted.")
            );
        };
    });
}

// CREATE — Save a new workout
function dbAddWorkout(workout) {
    return executeTransaction(
        "readwrite",
        store => store.add(workout)
    );
}

// READ — Get all workouts
function dbGetAllWorkouts() {
    return executeTransaction(
        "readonly",
        store => store.getAll()
    );
}

// READ — Get a workout by ID
function dbGetWorkoutById(id) {
    return executeTransaction(
        "readonly",
        store => store.get(id)
    );
}

// UPDATE — Update an existing workout
function dbUpdateWorkout(workout) {
    return executeTransaction(
        "readwrite",
        store => store.put(workout)
    );
}

// DELETE — Delete a workout
function dbDeleteWorkout(id) {
    return executeTransaction(
        "readwrite",
        store => store.delete(id)
    );
}

// FILTER — Get workouts by sport
function dbGetWorkoutsBySport(sport) {
    return executeTransaction(
        "readonly",
        store => store.index("sport").getAll(sport)
    );
}
