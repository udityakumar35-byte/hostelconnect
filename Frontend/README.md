# HostelConnect Frontend

React + Vite frontend for the HostelConnect Spring Boot backend.

## Important
This project intentionally contains **no fake/demo complaint, user, reward, notification, department or leaderboard records**. Screens render API data or clear empty states.

## Run
```bash
npm install
npm run dev
```

Default frontend: `http://localhost:5173`

Default backend expected by the app:
`http://localhost:8081/api`

To change it, create `.env`:
```env
VITE_API_BASE_URL=http://localhost:8081/api
```

## Included
- JWT login/register
- Citizen dashboard
- Report issue form
- Browser camera capture
- Photo file selection
- Video file selection
- Browser geo-location button
- My complaints
- Notifications + mark-as-read
- Rewards
- Leaderboard
- Citizen profile
- Admin command center
- Complaint list
- SLA monitor
- Department list
- Community section
- Responsive layout

## Media note
The current backend contract uses `photoUrl` in `IssueRequest`. The frontend captures/selects photo/video files but does not invent a URL or pretend the file was uploaded. To persist files, add a multipart upload endpoint/storage in the backend, then connect the selected file to it.

## API assumptions
The frontend uses the endpoints already present in the HostelConnect backend:
- POST `/users/register`
- POST `/users/login`
- GET `/issues`
- GET `/issues/user/{userId}`
- GET `/admin/issues/overdue`
- GET `/admin/issues/pending`
- GET `/departments`
- GET `/notifications/user/{userId}`
- PUT `/notifications/{notificationId}/read`
- GET `/rewards/user/{userId}`
- GET `/leaderboard`

If your existing leaderboard path differs, update the one fetch call in `src/main.jsx`.
