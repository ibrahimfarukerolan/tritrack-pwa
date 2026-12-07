// =================================
// TRITRACK GEOLOCATION SERVICE
// =================================

// Check browser support
function isGeolocationSupported() {
    return "geolocation" in navigator;
}

// Convert geolocation errors into readable messages
function getGeolocationErrorMessage(error) {
    switch (error.code) {
        case 1:
            return "Location permission denied.";

        case 2:
            return "Your current location is unavailable.";

        case 3:
            return "Location request timed out. Please try again.";

        default:
            return "An unexpected location error occurred.";
    }
}

// Get the user's current location
function getCurrentLocation() {
    return new Promise((resolve, reject) => {

        if (!isGeolocationSupported()) {
            reject(new Error(
                "Geolocation is not supported by this browser."
            ));
            return;
        }

        if (!window.isSecureContext) {
            reject(new Error(
                "Geolocation requires HTTPS or localhost."
            ));
            return;
        }

        navigator.geolocation.getCurrentPosition(

            // Success callback
            position => {
                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: new Date(
                        position.timestamp
                    ).toISOString()
                };

                resolve(location);
            },

            // Error callback
            error => {
                reject(new Error(
                    getGeolocationErrorMessage(error)
                ));
            },

            // Geolocation options
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

// Format location for display
function formatLocation(location) {
    if (!location) {
        return "No location recorded.";
    }

    return `${location.latitude.toFixed(5)}, ${
        location.longitude.toFixed(5)
    }`;
}

// Format location accuracy
function formatLocationAccuracy(location) {
    if (!location) {
        return "Unknown";
    }

    return `±${Math.round(location.accuracy)} m`;
}
