# Career Path Planner

**Career Path Planner** is an AI-powered tool that gives college students a personal, realistic career plan to reach their dream job.

🌐 **Live Demo:** [https://careers-path-planner.vercel.app/](https://careers-path-planner.vercel.app/)

---

## The Problem

Most college students face three big challenges:
1. **They don't know which specific career path to pick** based on their degree and personal interests.
2. **They don't know which technical or soft skills they lack** compared to real-world job requirements.
3. **They don't know what to do next** or how to study efficiently outside college classes without getting overwhelmed.

---

## The Solution

A student simply fills in five simple details:
- **Education:** Current degree, major, and year of study.
- **Current Skills:** Technical or soft skills they have already practiced.
- **Interests:** Industry domains that excite them.
- **Target Career:** The job role they want to land.
- **Weekly Hours:** Time they can commit each week (between 1 and 40 hours).

The app instantly generates a custom plan divided into three clear cards:
1. **Where You Stand:** Your estimated role match score, core strengths, and a plain-English assessment of your foundation.
2. **Skill Gaps:** High-priority missing skills, exactly why employers look for them, and practical tips on how to bridge each gap.
3. **Your Weekly Roadmap:** A 4-week step-by-step action plan fitted to your weekly study hours, ending with one concrete action to complete today.

---

## How AI is Used

The student's inputs are sent to the **Google Gemini API** through a secure serverless backend route (`/api/plan`).

- **Sanitization & Safety:** The backend strips HTML tags, validates input lengths (max 500 characters per field), and enforces hour limits (1 to 40) before sending data to Gemini.
- **Structured JSON Output:** Gemini processes the student profile and returns a validated JSON object with three required sections: `whereYouStand`, `skillGaps`, and `weeklyRoadmap`.
- **Fast, Reliable Failover:** The backend uses high-speed Gemini Flash models with automatic failover and graceful fallback, ensuring students receive their roadmap in seconds without timeouts or crashes.
- **Privacy First:** The API key is kept strictly on the server and is never logged or exposed to the frontend.

---

## Tech Stack & Tools

- **Google Gemini API:** Fast generative AI models (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`) for personalized roadmaps and skill gap analysis.
- **Next.js & React:** Single-page application architecture with serverless API routes and fast page rendering.
- **Tailwind CSS:** Modern responsive design with physical tactile textures, accessible mobile contrast, and skeleton shimmer animations.
- **Antigravity:** Agentic development environment and workflow orchestration.
- **Vercel:** Cloud hosting platform for serverless Next.js deployment and secure environment variable injection.
- **GitHub:** Source code management and version control.
- **Supabase (Ready / Optional):** Scalable cloud backend for storing user profiles and bookmarking roadmaps.

---

## Setup Steps

Follow these simple steps to run the project locally on your machine:

### 1. Clone the repository
```bash
git clone https://github.com/muddassirm942-source/Careers-path-planner.git
cd Careers-path-planner
```

### 2. Set up your environment variables
Copy the template file to create your local `.env`:
```bash
cp .env.example .env
```
Open `.env` in your text editor and add your Google Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```
*(You can get a free key at [Google AI Studio](https://aistudio.google.com/)).*

### 3. Install dependencies
```bash
npm install
```

### 4. Run the development server
```bash
npm run dev
```

Open your browser and navigate to **`http://localhost:3000`**.

---

## Live Link

🌐 **Vercel Live Application:** [https://careers-path-planner.vercel.app/](https://careers-path-planner.vercel.app/)

---

## Demo Video

[Demo Video](https://drive.google.com/file/d/1j6Ovo2_N7xZOOJjKe2ICfln1cf1AiHFA/view?usp=drivesdk)

---

## Future Work

- **Interactive Career Exploration:** Browse in-demand tech and business careers with salary benchmarks and required skill sets.
- **Project Recommendations:** Get curated, open-source project ideas tailored to your target job to build an impressive GitHub portfolio.
- **Progress Dashboard:** Track your weekly roadmap completion, check off finished tasks, and earn milestones as you learn.
