const express = require("express");
const axios = require("axios");
const app = express();
app.use(express.json());

const CLIENT_ID = process.env.AZURE_CLIENT_ID;
const CLIENT_SECRET = process.env.AZURE_CLIENT_SECRET;
const TENANT_ID = process.env.AZURE_TENANT_ID || "blueyonderapac.onmicrosoft.com";
const SCOPE = process.env.AZURE_SCOPE || "https://blueyonderapac.onmicrosoft.com/50d4a6de-1a61-453a-85cd-c6f7728de8e1/.default";
const API_KEY = process.env.AUTH_SERVICE_API_KEY;

let cachedToken = null;
let tokenExpiry = 0;

app.use((req, res, next) => {
  const key = req.header("x-api-key");
  if (!key || key !== API_KEY) return res.status(401).json({ error: "Unauthorized" });
  next();
});

app.get("/get-token", async (req, res) => {
  try {
    const now = Date.now();
    if (cachedToken && now + 60000 < tokenExpiry) return res.json({ access_token: cachedToken, expires_at: tokenExpiry });

    const params = new URLSearchParams();
    params.append("client_id", CLIENT_ID);
    params.append("client_secret", CLIENT_SECRET);
    params.append("scope", SCOPE);
    params.append("grant_type", "client_credentials");

    const response = await axios.post(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, params.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" }
    });

    cachedToken = response.data.access_token;
    tokenExpiry = Date.now() + (response.data.expires_in || 3600) * 1000;

    return res.json({ access_token: cachedToken, expires_at: tokenExpiry });
  } catch (err) {
    return res.status(500).json({ error: err.response?.data || err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Helper service running on port ${PORT}`));
