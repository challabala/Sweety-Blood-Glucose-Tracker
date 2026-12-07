# Sweety demo walkthrough (2–3 minutes)

## Prepare the recording

1. Install dependencies, configure `server/.env` and `client/.env`, then apply the migration and seed the database as described in the root README.
2. Start the backend (`cd server && npm run dev`) and frontend (`cd client && npm run dev`). Confirm the app opens at `http://localhost:5173` and the API health route responds.
3. Open OBS Studio. Add a **Window Capture** source for the browser, set the recording canvas to 1920 × 1080 at 30 fps, and select a local recording folder. Keep terminal windows and environment files out of the capture.
4. Start recording, follow the timed sequence below, then stop the recording and review it for private information before sharing. A 1080p MP4 or MKV is suitable for a 2–3 minute submission video.

## Walkthrough and suggested narration

| Time | Action | Suggested narration |
| --- | --- | --- |
| 0:00–0:15 | Open `/login`; briefly show `/register`, then return to login. | “This is Sweety, a personal blood glucose tracker. Users can create an account or sign in; sessions use a protected HTTP-only cookie.” |
| 0:15–0:35 | Sign in with the public demo credentials in the README. Show the dashboard cards and today's readings. | “The dashboard summarizes today’s highest, lowest, average, and total readings.” |
| 0:35–0:55 | Select **Add Reading**. Save today's unused `AFTER_DINNER` slot with a valid value, such as 146 mg/dl. Return to the dashboard. | “A reading belongs to one of four daily slots. Values and dates are validated, with no more than four entries per day.” |
| 0:55–1:15 | Open History, edit an existing reading, and save a small value change. | “History lets the user find, edit, and remove their own entries.” |
| 1:15–1:35 | Return to History. Change page size if useful, click **Next**, then return to the first page. | “The history list is paginated, and users can choose the page size. The demo dataset spans multiple pages.” |
| 1:35–2:00 | Open the dashboard and scroll to the monthly chart. Point to the four series, then choose the previous month. | “The chart uses saved readings from the selected month. Blank slots stay as gaps instead of connecting across missing data.” |
| 2:00–2:20 | Open Reports and show Daily, Month-to-Date, and Previous-Month cards. | “Reports compare a selected day with month-to-date and the previous full month.” |
| 2:20–2:40 | Use browser responsive mode at 375 px wide and show the dashboard and chart. | “The dashboard and chart adapt to a mobile viewport.” |

Before recording, verify the selected dates still have the entries described above. The seed command leaves today's after-dinner slot free; if it has already been used, choose another unfilled slot or seed the demo data again.

## Screenshot capture

Capture screenshots from the running app after seeding, while signed in as the demo user. Save the images under `docs/screenshots/`, crop only browser chrome (not app content), and avoid showing passwords, terminal output, or environment configuration. Suggested filenames are listed in `docs/screenshots/README.md`.
