// Applies to children started by Node. The parent shell needs these at startup.
process.env.POWERSHELL_TELEMETRY_OPTOUT = "1";
process.env.DO_NOT_TRACK = "1";

// Keep fixtures same-origin even with local developer overrides in .env.
process.env.VITE_API_BASE_URL = "";
process.env.VITE_WS_BASE_URL = "";
process.env.UDA_API_PROXY = "http://127.0.0.1:8000";
