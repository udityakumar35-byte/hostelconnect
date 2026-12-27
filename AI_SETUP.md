# HostelConnect AI Intelligence Suite

HostelConnect includes a full 15-feature AI Intelligence & Municipal Automation Layer under `/api/ai`.

## All 15 AI Features Implemented

1. **Image Classification (Computer Vision)**:
   - Identifies specific issue types directly from uploaded photos/camera captures or URLs: Potholes, Broken Street Lights, Garbage Overflows, Water Supply Pipeline Leaks, Blocked Drains, Open Manholes, Fallen Wires, etc.
   - Endpoint: `POST /api/ai/classify-image`
   - Auto-populates title, description, category, and priority in 1-click in the Report Issue interface.

2. **AI Complaint Classification**:
   - Automatically maps complaint title and description into standard municipal categories (`ROAD`, `STREET_LIGHT`, `SANITATION`, `WATER`, `PUBLIC_SAFETY`, `STRAY_ANIMAL`, `DRAINAGE`, `UNAUTHORIZED_CONSTRUCTION`, `OTHER`).

3. **AI Priority Prediction**:
   - Assesses public hazard severity and assigns `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL` priority (e.g. active gas leaks, dangling live electric wires, open deep manholes).

4. **AI Department Recommendation**:
   - Suggests and routes tickets to appropriate municipal departments (e.g., Road Infrastructure, Electrical Division, Solid Waste Management, Jal Board / Sewerage, Animal Welfare).

5. **Duplicate Complaint Detection**:
   - Geospatial triangulation (Haversine formula within 300m) + token semantic similarity (Jaccard / Levenshtein + LLM scoring).
   - Real-time inline alert banner with matching issue ID, title, and distance in meters.
   - Endpoint: `POST /api/ai/duplicate-check`

6. **AI Hotspot Detection**:
   - Spatial clustering algorithm that groups nearby complaints into problem density zones, identifies high-frequency categories, and alerts municipal admins.

7. **AI SLA Risk Prediction**:
   - Analyzes remaining deadline time, ticket priority, category backlog, and department workload to predict SLA risk: `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.

8. **AI Citizen Assistant (Chatbot & Q&A)**:
   - Interactive conversational assistant with natural language advice (how to report, status tracking, SLA timeframes, rewards) and draft complaint conversion.
   - Endpoint: `POST /api/ai/assistant`

9. **AI Admin Summary**:
   - Executive briefing for municipal leaders: daily digest, overdue bottlenecks, emergency interventions, and resolution efficiency.

10. **AI Trend Prediction**:
    - Analyzes historical complaint patterns to forecast future civic spikes (e.g., monsoon drainage surges, summer water shortages, festive garbage surges).

11. **AI Fraud & Spam Detection**:
    - Filters gibberish strings, commercial promo spam, abusive content, and location anomalies with spam confidence score and explanation.

12. **Sentiment Analysis**:
    - Evaluates citizen tone and urgency: `POSITIVE`, `NEUTRAL`, `NEGATIVE`, `FRUSTRATED`, or `URGENT` with emotional polarity rating.

13. **Location Intelligence**:
    - Localized spatial analysis for any coordinates: active nearby complaints within 2km, zone safety score, dominant problems, and municipal action plan.
    - Endpoint: `GET /api/ai/location-intelligence?lat=...&lng=...`

14. **Smart Notifications Generator**:
    - Generates personalized, polite SMS/Push notifications customized for the citizen, category, status transition (`SUBMITTED`, `IN_PROGRESS`, `RESOLVED`, `ESCALATED`), and assigned department.
    - Endpoint: `POST /api/ai/smart-notification`

15. **Personalized Civic Challenges**:
    - Analyzes citizen reporting history and points to generate gamified quests (e.g., "Night Guardian", "Zero-Waste Champion", "Drain Sentinel") with bonus XP and badges.
    - Endpoint: `GET /api/ai/challenge/{userId}`

---

## Zero-Downtime Multi-Engine Architecture

- **Google Gemini API** (`GEMINI_API_KEY`): Multimodal vision & language inference using Gemini models.
- **OpenAI API** (`OPENAI_API_KEY`): Vision & language inference using OpenAI models.
- **Built-in Heuristic AI Fallback Engine**: If no API key is set or during offline/local testing, all 15 features work immediately with rule-based NLP, spatial geo-clustering, duplicate matching, sentiment lexicons, and computer vision classification heuristics without any error or downtime.

---

## Environment Configuration

Set the environment variables in your terminal or OS:

### Option A: Google Gemini (Recommended)
```bash
setx GEMINI_API_KEY "YOUR_GEMINI_API_KEY"
setx GEMINI_MODEL "gemini-1.5-flash"
```

### Option B: OpenAI
```bash
setx OPENAI_API_KEY "YOUR_OPENAI_API_KEY"
setx OPENAI_MODEL "gpt-4o-mini"
```

### Database Password
```bash
setx MYSQL_PASSWORD "YOUR_MYSQL_PASSWORD"
```

---

## API Endpoints Summary

All endpoints require JWT Bearer Authentication (`Authorization: Bearer <TOKEN>`):

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ai/classify-image` | Classifies photos (pothole, streetlight, garbage, etc.) and auto-fills fields |
| `POST` | `/api/ai/analyze` | 360° Complaint analysis (Category, Priority, Dept, Duplicate, Spam, Sentiment, SLA) |
| `POST` | `/api/ai/duplicate-check` | Dedicated duplicate scanner with geospatial distance |
| `POST` | `/api/ai/assistant` | Interactive Citizen Assistant chatbot & draft builder |
| `GET` | `/api/ai/insights` | Admin summary, Hotspot detection, Trend prediction, SLA risk |
| `GET` | `/api/ai/location-intelligence` | Nearby complaints and localized safety score by lat/lng |
| `POST` | `/api/ai/smart-notification` | Generates personalized citizen notifications |
| `GET` | `/api/ai/challenge/{userId}` | Generates gamified personalized civic challenges |
