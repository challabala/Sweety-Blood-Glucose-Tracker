# AGENTS.md — Sweety – Blood Glucose Tracker

## Repository & Branch
- **GitHub Repository:** `https://github.com/challabala/Sweety-Blood-Glucose-Tracker`
- **Target Branch:** `main`

## Project Rules
- **Frontend:** React.js (Vite), JavaScript (no TypeScript), Tailwind CSS, React Router, Axios
- **Backend:** Node.js, Express.js, JavaScript (no TypeScript), Prisma ORM
- **Database:** PostgreSQL (Neon cloud database only; no MongoDB)
- **Authentication:** JWT + `bcrypt`
- Keep code beginner-friendly and modular.
- Never hardcode or commit secrets (`.env` files must stay gitignored; commit only `.env.example` templates).
- Do not push incomplete or untested features.
- Never use force push (`git push --force`) or rewrite existing commits unnecessarily.

## Mandatory GitHub Workflow (After Every Meaningful Change)
1. Implement the requested development task.
2. Test the completed changes (lint, build, server/API/UI checks as applicable).
3. Review the Git status and diff (`git status`, `git diff`).
4. Stage only the relevant files (`git add ...`, verifying no secrets or build artifacts are staged).
5. Create a short, natural commit message that clearly describes the change (for example, `Add pagination to reading history`). Conventional Commit prefixes are optional; avoid vague messages such as `Changes` or `Final update`.
6. Push the commit to GitHub `main` (`git push origin main`).
7. Verify that the push succeeded (`git status`, `git ls-remote origin main`, `git log -1`).
8. Report the commit hash and GitHub status.

- Do not rewrite published history, amend published commits, or force-push.



## Frontend UI/UX Standards

- Use shadcn/ui as the primary component library.
- Use MUI for selected specialized components.
- Use Sonner for toast notifications.
- Use Lucide React for icons.
- Implement loading states for asynchronous operations.
- Implement password show/hide in login and signup.
- Ensure all pages are responsive.
- Follow a consistent color palette and spacing system.
- Use reusable components.
- Maintain accessibility and keyboard navigation.
- Never break existing API integrations.
- Test desktop, tablet and mobile layouts.
- Avoid duplicate component libraries for the same purpose.
- Follow the project's mandatory Git commit and push workflow.
