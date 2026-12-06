// Connection status elements
const connectionStatus = document.getElementById("connection-status");
const statusText = document.getElementById("status-text");

// Update the connection status
function updateConnectionStatus() {
    if (navigator.onLine) {
        statusText.textContent = "Online";
        connectionStatus.classList.remove("offline");
    } else {
        statusText.textContent = "Offline";
        connectionStatus.classList.add("offline");
    }
}

// Listen for connection changes
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

// Set the initial connection status
updateConnectionStatus();

console.log("TriTrack initialized successfully.");
