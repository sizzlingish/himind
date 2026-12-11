// Base URL of the backend API.
// Local dev: falls back to http://localhost:5000.
// Production: set VITE_API_URL (e.g. https://himind-backend.onrender.com) in your hosting dashboard.
export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
