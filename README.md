# 🛡️ CivicAegis
> **Autonomous 3D Civic Guardian Platform — Powered by Google AI Studio & Gemini**

CivicAegis is an AI-powered civic engagement platform that transforms how communities report, validate, and resolve infrastructure issues. Built as an immersive **3D interactive microsite**, it combines a holographic Three.js globe, real-time 2D map search, multimodal Gemini AI analysis, and crowdsourced civic gamification into a single, deployable web experience.

---

## 🏆 Key Features

### 🌐 Interactive 3D Holographic Globe (Three.js)
- Rotating wireframe globe with procedurally generated world continents (zero external textures).
- Color-coded pulsing 3D pins represent active civic issues based on severity and resolution status.
- Click anywhere on the globe to lock coordinates in **DMS format** (`23°22′N 85°20′E`).
- Smooth orbital drag-rotation, scroll zoom, and animated selection markers.

### 🗺️ 2D Leaflet Map with Search
- Toggle between the 3D Globe and a full-screen 2D dark-themed Leaflet map.
- **Floating glassmorphic search bar** — type any city, region, or address to geocode via Nominatim API.
- Click search results to fly to the location, automatically placing markers on both the 2D map and 3D globe.
- Dashboard panels **automatically slide offscreen** in 2D mode for full map focus, and restore on return to 3D.

### 🤖 Google AI Studio & Gemini Integration (Full Depth)
- **Multimodal Analysis (Image, Video & Audio):** Users can upload photos, video clips, or voice recordings of infrastructure issues. Gemini analyzes them to classify the issue, assess severity, and suggest safety precautions.
- **System Instructions (`systemInstruction`):** The AI persona ("CivicAegis Sentinel — autonomous civic inspector") is defined at the API configuration level for consistent, professional outputs.
- **Strict JSON Response Schema (`responseSchema`):** Output structure is enforced at the API level with required fields (`category`, `severity`, `description`, `safetynote`, `official_draft`), guaranteeing 100% reliable frontend parsing.
- **Structured JSON Mode (`responseMimeType`):** Combined with schema enforcement for zero-crash structured output delivery.
- **Autonomous Multi-Step Agent Reasoning:** The AI console displays a visible step-by-step reasoning chain — duplicate checking, historical cross-referencing, severity assessment, geocode verification, draft composition, and dispatch recommendation — simulating an intelligent agent workflow.

### 🏅 Crowdsourced Verification & Civic Gamification
- Citizens earn **Civic Karma (XP)** for logging issues, upvoting reports, and verifying community submissions.
- Upvote thresholds trigger automatic status escalation (auto-dispatch to municipal authorities once quorum is reached).
- Live leaderboard tracks top civic contributors.

### 📍 Smart Coordinate System
- Coordinates displayed in strict **DMS (Degrees-Minutes-Cardinal)** format: `23°22′N 85°20′E`.
- Paste any decimal or DMS coordinate into the location field for auto-parsing, reverse geocoding, and globe navigation.
- **Reverse Geocoding** via Nominatim resolves coordinates to human-readable street addresses.

### 🎨 Premium Design System
- **Obsidian cyberpunk** color palette with neon-glow accents (cyan `#00f2fe`, green `#00ff87`, purple `#bf5af2`).
- Apple/Stripe-inspired **glassmorphism** (`backdrop-filter: blur(20px) saturate(190%)`).
- Custom dark scrollbars, micro-animations, smooth hover transitions, and responsive layout.
- Typography: Space Grotesk (headings) + Plus Jakarta Sans (body) via Google Fonts.

---

## 🛠️ Google Technologies Utilized

| Technology | How It's Used |
|---|---|
| **Google AI Studio** | Core AI engine and deployment platform |
| **Gemini 1.5 Flash API** | Multimodal vision/audio analysis — classifies civic issues from photos, videos, and audio recordings |
| **System Instructions** | Defines the CivicAegis Sentinel persona at the API configuration level |
| **Response Schema Enforcement** | Strict JSON output schema with required fields — prevents parsing failures |
| **Structured JSON Mode** | `responseMimeType: "application/json"` ensures clean, parseable responses |
| **Multimodal Inputs** | Accepts `image/*`, `video/*`, and `audio/*` media types via `inlineData` |
| **Google Fonts** | Space Grotesk & Plus Jakarta Sans for premium typography |

---

## 🚀 Quick Start (Local Run)

CivicAegis is a **zero-dependency, client-side web application**. No `npm install` required.

### Option A: Direct Open
1. Clone or download this repository.
2. Double-click `index.html` in any modern browser (Chrome, Edge, Safari).

### Option B: Local Dev Server
```bash
# Using Node.js
npx serve ./

# Using Python
python -m http.server 8000
```
Open `http://localhost:3000` (or `http://localhost:8000`).

---

## ⚙️ Connecting Your Google AI Studio API Key

1. Click **API Settings** (⚙️ icon) in the top-right navigation bar.
2. Paste your Google AI Studio API Key (`AIzaSy...`).
3. Click **Save Configurations**.

> 💡 **How to get a key:** Visit [Google AI Studio](https://aistudio.google.com/) → Click **Get API Key** → Create and copy.

The key is stored in your browser's `localStorage` and is **only** transmitted to Google's official API endpoint (`generativelanguage.googleapis.com`). Without a key, the app runs in **Demo Sandbox Mode** with pre-built simulation templates.

---

## 📁 Project Structure

```
├── index.html      # Main application markup (dashboard, modals, map containers)
├── styles.css      # Complete design system (glassmorphism, animations, responsive)
├── app.js          # Core logic (Three.js globe, Leaflet map, Gemini API, gamification)
└── README.md       # This file
```

---

## 🤖 Vibe-Coding Workflow & AI Collaboration

Built under the **Vibe2Ship Hackathon** guidelines through rapid AI-paired iterations:

| Phase | Description |
|---|---|
| **Ideation** | Assessed civic infrastructure problem spaces; selected multimodal municipal reporting |
| **Design System** | Established obsidian-neon CSS tokens, glassmorphism variables, and typography |
| **3D Globe Engine** | Programmed Three.js viewport with polar-to-Cartesian coordinate mapping and procedural continent rendering |
| **2D Map Integration** | Added Leaflet dark tiles, floating search bar, click-to-select, and automatic focus transitions |
| **Agent Integration** | Built browser-to-API wrapper with system instructions, schema enforcement, and multi-step reasoning |
| **Multimodal Expansion** | Extended file inputs to video and audio; leveraged Gemini's full multimodal capabilities |
| **Polish & Deploy** | Refined animations, updated documentation, and prepared for Google Cloud Run deployment |
