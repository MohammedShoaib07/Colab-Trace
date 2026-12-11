# MASTER BUILD PROMPT — COLLABTRACE

## Project Identity

Build a complete, production-minded web application named **CollabTrace**.

**Tagline:** Understand Teamwork. Detect Patterns. Improve Collaboration.

CollabTrace is an AI-powered collaboration intelligence platform designed primarily for college students, student project teams, team leaders and faculty.

The platform analyzes team collaboration using GitHub repository activity and internal project task management. It identifies unusual collaboration patterns, workload imbalances and changes in participation using machine learning.

This must be a fully functional, end-to-end application, not a static UI prototype.

---

# 1. CORE OBJECTIVES

Build a platform that allows users to:

1. Sign in using GitHub authentication.
2. Create teams and invite team members.
3. Create college projects.
4. Submit GitHub repository URLs.
5. Connect and verify GitHub repositories.
6. Automatically collect repository activity.
7. Manage internal project tasks.
8. Track individual task completion.
9. Analyze member-wise collaboration patterns.
10. Detect unusual activity using machine learning.
11. Generate evidence-based anomaly explanations.
12. View individual and team analytics.
13. Generate project collaboration reports.

The application must be usable from authentication through project creation, repository submission, synchronization, analysis and report generation.

# 2. TECHNOLOGY STACK

Use the following technologies.

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React icons

### Backend
- Python
- FastAPI
- SQLAlchemy ORM
- Pydantic
- Alembic

### Database
- SQLite

IMPORTANT:
- Use SQLite as the only database for this version.
- Do not use PostgreSQL.
- Do not use MongoDB.
- Do not use Firebase or Supabase as a replacement for the database.
- Store the database in a configurable persistent location.
- Use SQLAlchemy so that future database migration remains possible.

### Machine Learning
- Python
- Pandas
- NumPy
- Scikit-learn
- Isolation Forest
- Statistical anomaly analysis

### Integrations
- GitHub OAuth App for authentication.
- GitHub App or appropriately authorized GitHub access for repository integration.
- GitHub REST API for repository data.

### Deployment
- Frontend: Vercel compatible.
- Backend: Render compatible.
- Database: SQLite on a persistent backend disk.

# 3. APPLICATION DESIGN

Create a premium, modern SaaS interface.

### Design direction

Use:
- Dark navy background.
- Teal/cyan accent colors.
- Subtle borders.
- Clean typography.
- Modern cards.
- Professional charts.
- Smooth transitions.
- Consistent spacing.
- Responsive layouts.

Avoid:
- Excessive gradients.
- Excessive animations.
- Unnecessary decorative elements.
- Cluttered dashboards.
- Oversized headings.
- Generic AI-generated website appearance.

The application should feel like a professional developer analytics platform.

### Main navigation

Create a sidebar containing:

1. Overview
2. My Teams
3. Projects
4. Repository Analytics
5. Tasks
6. Collaboration Insights
7. Anomaly Reports
8. Reports
9. Notifications
10. Settings

Show navigation items based on the authenticated user's permissions.

# 4. GITHUB AUTHENTICATION

Implement complete GitHub OAuth authentication.

### Login page

Create a professional login page with:

- CollabTrace logo and branding.
- Project tagline.
- Continue with GitHub button.
- Short explanation of the platform.
- Clean responsive layout.

### Authentication flow

1. User clicks Continue with GitHub.
2. Redirect to GitHub authorization.
3. Use OAuth state validation.
4. GitHub redirects to the FastAPI callback.
5. Backend securely exchanges the authorization code.
6. Fetch the authenticated user's GitHub profile.
7. Fetch email using the authorized GitHub user email endpoint when necessary.
8. Create a new user or update an existing user.
9. Create an authenticated application session.
10. Redirect the user to onboarding or dashboard.

### User information

Store:

- Internal user ID.
- GitHub user ID.
- GitHub username.
- Full name.
- Email.
- Avatar URL.
- Account creation date.
- Last login date.

Use the immutable GitHub user ID as the identity key.

### Security requirements

- Keep OAuth client secrets on the backend.
- Never expose secrets in frontend code.
- Validate OAuth state.
- Use secure HttpOnly cookies.
- Use SameSite cookie settings appropriately.
- Implement CSRF protection.
- Never store GitHub access tokens in localStorage.
- Never expose access tokens through API responses.
- Implement session expiration and logout.
- Validate authorization on protected endpoints.

Use minimum permissions for login, such as read:user and user:email where needed.

Do not request repository permissions merely to authenticate a user.

# 5. ONBOARDING

After the first login, show an onboarding flow.

Collect:
- Full name.
- College name.
- Department.
- Academic year/semester.
- Preferred role.

Allow users to choose:
- Create a new team.
- Join an existing team using an invitation code.
- Explore their dashboard.

Allow profile editing later.

# 6. TEAM MANAGEMENT

Implement complete team management.

### Create team
Fields:
- Team name.
- Description.
- Project category.
- Team leader.

### Join team
Allow joining using a unique invitation code.

### Team members

Display:
- Name.
- GitHub username.
- Profile picture.
- Team role.
- Joining date.

Roles:
- Team Leader.
- Member.
- Faculty/Reviewer.

Permissions:
- Team leaders can manage team settings and projects.
- Members can view their projects and manage assigned tasks.
- Faculty can view authorized project reports.
- Users cannot access unrelated private teams.

# 7. PROJECT MANAGEMENT

Allow team leaders to create projects.

Project information:
- Project title.
- Description.
- Technology stack.
- Start date.
- Submission deadline.
- Team ID.
- Project status.

Project statuses:
- Planning.
- Active.
- Under Review.
- Completed.

Each project should have its own workspace.

A team may have multiple projects.

# 8. GITHUB REPOSITORY SUBMISSION

This is one of the most important modules.

Create a dedicated Submit Repository page.

### Submission interface

Allow the team leader to paste a repository URL.

Example:

https://github.com/organization/smart-attendance

### Repository validation

When submitted:

1. Validate the URL format.
2. Extract repository owner.
3. Extract repository name.
4. Check that the repository exists.
5. Verify that the submitting user has authorized access.
6. Fetch repository metadata.
7. Retrieve the default branch.
8. Retrieve available collaborator information where authorized.
9. Associate the repository with the selected project.
10. Start the initial synchronization.

Reject malformed URLs and unsupported repository hosts.

Prevent duplicate repository associations unless explicitly allowed by project policy.

### Public repositories

Support publicly accessible repository information through the GitHub API.

### Private repositories

Support private repository access using a GitHub App installation flow.

Allow a user with appropriate repository permissions to install the CollabTrace GitHub App and select the repository.

Use minimum required permissions and read-only access wherever possible.

Keep login authentication and repository authorization separate.

### Repository details page

Display:
- Repository name.
- Owner.
- Description.
- Default branch.
- Visibility.
- Last synchronized time.
- Sync status.
- Connected project.
- Sync button.
- Disconnect repository option.

# 9. GITHUB DATA COLLECTION

Create a dedicated GitHub integration service.

Use GitHub REST API endpoints.

### Commits

GET /repos/{owner}/{repo}/commits

Collect:
- Commit SHA.
- Author.
- Committer.
- Commit message.
- Timestamp.
- Parent commits.
- Changed file information where available.

### Pull requests

GET /repos/{owner}/{repo}/pulls

Collect:
- PR number.
- Author.
- Creation date.
- Merge date.
- State.
- Review status.
- Changed files.
- Additions and deletions where available.

### Pull request reviews

GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews

Collect:
- Reviewer.
- Review state.
- Review timestamp.
- Associated PR.

### Issues

GET /repos/{owner}/{repo}/issues

Collect:
- Issue creator.
- Assignees.
- Labels.
- Status.
- Creation timestamp.
- Closing timestamp.

Exclude pull requests when processing the issues endpoint.

### Comments

Collect issue and pull request discussion activity.

### Additional metadata

Collect:
- Repository creation date.
- Default branch.
- Repository language.
- Branch information where relevant.
- Collaborator information when authorized.

### Data synchronization

Implement:

1. Initial repository synchronization.
2. Manual synchronization.
3. Incremental synchronization.
4. Webhook-based synchronization as an optional extension.

Handle:
- Pagination.
- API rate limits.
- API errors.
- Missing authors.
- Deleted accounts.
- Duplicate events.
- Incomplete historical information.

Never create fake GitHub activity when an API request fails.

Use idempotent synchronization and avoid duplicating previously imported activities.

Map GitHub accounts to CollabTrace users using GitHub user IDs wherever possible.

For unmatched commit authors, maintain an unresolved identity record instead of assigning the contribution to an incorrect student.

# 10. INTERNAL TASK MANAGEMENT

Create a complete project task management module.

### Task creation

Fields:
- Task title.
- Description.
- Assigned member.
- Priority.
- Start date.
- Deadline.
- Status.

Priority:
- Low.
- Medium.
- High.
- Critical.

Status:
- To Do.
- In Progress.
- Review.
- Completed.

### Task features

- Create tasks.
- Edit tasks.
- Delete tasks with permission checks.
- Assign tasks.
- Reassign tasks.
- Update task status.
- Add comments.
- Submit deliverables.
- Track completion dates.
- View task history.
- Filter by member, priority and status.

### Deliverables

Allow users to submit supporting evidence.

Support:
- Documents.
- Images.
- Source code links.
- External resource links.
- GitHub pull request links.

Validate uploads, limit file sizes and store uploads securely.

### Task history

Maintain a complete audit trail.

Record:
- Who created a task.
- Who changed its status.
- Previous status.
- New status.
- Timestamp.
- Comments.
- Deliverable submissions.

Do not overwrite historical task activity.

# 11. COLLABORATION DATA PROCESSING

Create a feature engineering module.

For each member, calculate features over configurable time windows, preferably weekly.

Features:

1. commits_per_week
2. pull_requests_created
3. pull_requests_reviewed
4. issues_created
5. issues_resolved
6. discussion_participation
7. tasks_assigned
8. tasks_completed
9. task_completion_rate
10. activity_consistency
11. deadline_concentration
12. collaboration_frequency
13. workload_share
14. activity_change_over_time

Account for:
- Different project roles.
- Project duration.
- Different task types.
- Non-GitHub contributions.
- Missing data.
- Team size.
- Historical baselines.

Do not treat all features as equally reliable.

Do not equate commit count, lines of code or GitHub activity with actual work quality.

Store the extracted features in SQLite for historical comparisons.

# 12. MACHINE LEARNING ENGINE

Implement a hybrid collaboration anomaly detection system.

### Model 1: Isolation Forest

Use Scikit-learn IsolationForest.

Purpose:
Identify unusual combinations of collaboration features.

Input:
- Weekly commits.
- PR activity.
- Reviews.
- Task completion.
- Activity consistency.
- Collaboration frequency.
- Workload share.
- Deadline concentration.

Preprocessing:
- Handle missing values.
- Normalize or transform appropriate features.
- Remove irrelevant identifiers.
- Prevent future information from leaking into historical analysis.

Train and evaluate using appropriate project-level and time-aware splits where labelled evaluation data is available.

Do not train a model on arbitrary random synthetic values and claim that it understands genuine teamwork.

### Model 2: Statistical workload analysis

Calculate:
- Workload distribution.
- Activity concentration.
- Changes in individual activity.
- Differences between expected and observed activity.
- Team participation trends.

### Model 3: Temporal analysis

Analyze:
- Weekly contribution changes.
- Deadline-related activity.
- Long inactivity periods.
- Sudden increases or decreases.
- Historical consistency.

### Important model behaviour

The model must:
- Identify unusual patterns, not misconduct.
- Avoid universal comparisons between unrelated teams.
- Compare against suitable project and member baselines.
- Handle small datasets.
- Report insufficient data when appropriate.
- Include confidence and limitations where supported.
- Avoid producing fabricated certainty.

Use a minimum-data requirement before generating ML-based findings.

Use statistical and rule-based analysis as a fallback when there is insufficient data for a meaningful Isolation Forest analysis.

# 13. ANOMALY EXPLANATION ENGINE

Create an explanation engine that combines model outputs with actual supporting evidence.

Possible anomaly categories:

1. Unusually low recorded activity.
2. Sudden activity increase.
3. Deadline-concentrated activity.
4. Uneven recorded workload.
5. Low peer-review participation.
6. Inconsistent task completion.
7. Changes in collaboration patterns.

Each anomaly report must contain:

- Member name.
- Project.
- Anomaly category.
- Detection date.
- Relevant time window.
- Supporting observations.
- Historical comparison.
- Model score where applicable.
- Explanation.
- Suggested follow-up action.
- Review status.

Review statuses:
- New.
- Under Review.
- Resolved.
- Dismissed.

Allow the team leader or authorized faculty reviewer to add context and mark a finding as resolved or dismissed.

Never automatically punish, rank or accuse a student.

# 14. DASHBOARD

Create a complete dashboard.

Display:

### Overview cards
- Total projects.
- Total team members.
- Total recorded activities.
- Completed tasks.
- Pending tasks.
- Anomalies requiring review.

### Charts
- Weekly collaboration activity.
- Member-wise activity trends.
- Task completion trends.
- Workload distribution.
- Commit and PR history.
- Team participation timeline.

### Recent activity
Show:
- New commits.
- PR submissions.
- Reviews.
- Task updates.
- New deliverables.
- Anomaly notifications.

Allow filtering by project and date range.

All displayed data must come from actual backend API responses.

# 15. ANALYTICS PAGE

Create individual and team-level analytics.

### Individual analytics

Display:
- Recorded GitHub activity.
- Task completion.
- PR participation.
- Review participation.
- Activity timeline.
- Collaboration patterns.
- Historical changes.
- Anomaly findings.

### Team analytics

Display:
- Overall workload distribution.
- Member activity comparison.
- Task distribution.
- Collaboration network.
- Weekly participation.
- Project progress.

Clearly distinguish recorded activity from actual contribution quality.

Do not create a misleading contribution leaderboard based solely on commits.

# 16. REPORT GENERATION

Allow authorized users to generate project reports.

Report sections:

1. Project details.
2. Team members.
3. Connected repository.
4. Repository activity summary.
5. Individual member activity.
6. Task completion summary.
7. Workload distribution.
8. Detected anomalies.
9. Supporting evidence.
10. Model limitations.
11. Reviewer observations.

Provide a downloadable PDF report.

Ensure reports include the analysis date and selected time period.

Do not include private information that the requesting user is not authorized to view.

# 17. NOTIFICATIONS

Create an in-app notification system.

Notify users when:
- Added to a team.
- Assigned a task.
- Task deadline approaches.
- Task status changes.
- Repository synchronization fails.
- Repository synchronization succeeds.
- A new report is generated.
- An anomaly requires review.

Include read/unread status.

# 18. SQLITE DATABASE

Use SQLAlchemy ORM with SQLite.

Create models for:

- User
- Team
- TeamMember
- Project
- Repository
- GitHubAccount
- Activity
- Task
- TaskHistory
- TaskComment
- Deliverable
- MemberFeature
- AnomalyReport
- SyncLog
- Notification
- AuditLog

Use:
- Foreign keys.
- Appropriate indexes.
- Unique constraints.
- Timestamps.
- Referential integrity.
- Database migrations using Alembic.

Use SQLite WAL mode where appropriate.

Keep database configuration in environment variables.

For deployment, support a persistent database path rather than relying on temporary application storage.

Never store passwords or OAuth secrets in SQLite as plain text.

Encrypt sensitive stored tokens using a proper encryption key supplied through environment configuration.

# 19. BACKEND API

Implement REST endpoints with proper validation and documentation.

Authentication:
- GET /auth/github
- GET /auth/callback
- GET /auth/me
- POST /auth/logout

Teams:
- POST /teams
- GET /teams
- GET /teams/{team_id}
- POST /teams/join
- POST /teams/{team_id}/invite
- GET /teams/{team_id}/members

Projects:
- POST /projects
- GET /projects
- GET /projects/{project_id}
- PUT /projects/{project_id}
- DELETE /projects/{project_id}

Repositories:
- POST /repositories/submit
- GET /repositories/{repository_id}
- POST /repositories/{repository_id}/sync
- DELETE /repositories/{repository_id}

Tasks:
- POST /tasks
- GET /tasks
- GET /tasks/{task_id}
- PUT /tasks/{task_id}
- DELETE /tasks/{task_id}
- POST /tasks/{task_id}/comments
- POST /tasks/{task_id}/deliverables

Analytics:
- GET /analytics/{project_id}
- GET /analytics/{project_id}/members
- GET /analytics/{project_id}/activity

Machine learning:
- POST /ml/analyze/{project_id}
- GET /ml/status/{project_id}

Anomalies:
- GET /anomalies/{project_id}
- GET /anomalies/{anomaly_id}
- PUT /anomalies/{anomaly_id}/review

Reports:
- GET /reports/{project_id}
- POST /reports/{project_id}/generate

Notifications:
- GET /notifications
- PUT /notifications/{notification_id}/read

Use consistent response formats, appropriate HTTP status codes, validation and error handling.

Enforce authorization at the backend level for every protected resource.

# 20. FRONTEND ROUTES

Implement:

- /
- /login
- /onboarding
- /dashboard
- /teams
- /teams/:id
- /projects/:id
- /projects/:id/repository
- /projects/:id/tasks
- /projects/:id/analytics
- /projects/:id/anomalies
- /projects/:id/reports
- /settings

Implement reusable components.

Use:
- Protected routes.
- Role-based navigation.
- Loading states.
- Error states.
- Empty states.
- Toast notifications.
- Confirmation dialogs.
- Responsive sidebar.
- Reusable chart components.
- Pagination and filtering.

Do not hardcode dashboard statistics.

# 21. PROJECT STRUCTURE

Use a clean modular structure.

collabtrace/
  frontend/
    src/
      components/
      pages/
      layouts/
      hooks/
      context/
      services/
      utils/
      App.jsx
      main.jsx

  backend/
    app/
      main.py
      config.py
      database.py
      models/
      schemas/
      routers/
      services/
      security/
      ml/
        feature_engineering.py
        anomaly_detector.py
        explanation_engine.py
      utils/
    migrations/
    tests/
    requirements.txt

  README.md
  .gitignore

Keep frontend and backend responsibilities separate.

# 22. SECURITY AND PRIVACY

Implement:

- GitHub OAuth state validation.
- Secure session handling.
- CSRF protection.
- Input validation.
- Authorization checks.
- Repository access verification.
- Secure file uploads.
- Rate limiting on sensitive endpoints.
- Secure token encryption.
- Audit logging.
- Environment-based configuration.
- Proper CORS configuration.
- Protection against SQL injection through ORM usage.
- Protection against cross-team data access.

Never expose private repository data to unauthorized users.

Never make a definitive judgment about a student's honesty or effort using automated anomaly detection.

Allow members to view findings about their recorded activity and provide additional context.

# 23. TESTING REQUIREMENTS

Write tests for:

- GitHub OAuth flow.
- Session authentication.
- Team creation.
- Team joining.
- Project creation.
- Repository submission.
- Repository access verification.
- GitHub API synchronization.
- Duplicate activity prevention.
- Task creation.
- Task assignment.
- Task history.
- Feature extraction.
- Anomaly detection.
- Insufficient-data handling.
- Report generation.
- Role-based permissions.
- Cross-team access prevention.

Use mocked GitHub API responses for automated tests.

Create a demo dataset generator for testing, clearly separated from production data.

Test the system with:
- Balanced collaboration.
- Uneven task distribution.
- Low recorded activity.
- Deadline-concentrated activity.
- Missing GitHub identities.
- Projects with insufficient data.

Do not claim model accuracy without an appropriate labelled evaluation dataset.

# 24. IMPLEMENTATION ORDER

Build the application in this order.

Phase 1:
- Project setup.
- Frontend design system.
- FastAPI backend.
- SQLite setup.
- SQLAlchemy models.
- Alembic migrations.

Phase 2:
- GitHub OAuth.
- User profiles.
- Sessions.
- Onboarding.

Phase 3:
- Team management.
- Invitations.
- Project management.
- Permissions.

Phase 4:
- Repository submission.
- Repository verification.
- GitHub App integration for private repositories.
- GitHub API synchronization.

Phase 5:
- Internal task management.
- Comments.
- Deliverables.
- Task history.

Phase 6:
- Data processing.
- Feature extraction.
- Statistical analytics.
- Isolation Forest.
- Anomaly explanation.

Phase 7:
- Dashboard.
- Individual analytics.
- Team analytics.
- Anomaly reports.
- Notifications.

Phase 8:
- PDF report generation.
- Testing.
- Security checks.
- Deployment configuration.
- Documentation.

# 25. STRICT DEVELOPMENT RULES

These instructions are mandatory.

1. Build a real, working application.
2. Do not generate only frontend screens.
3. Do not use hardcoded analytics as actual results.
4. Do not use fake GitHub integration.
5. Do not create non-functional buttons.
6. Do not leave placeholder API endpoints.
7. Do not simulate successful authentication.
8. Do not invent GitHub activity when synchronization fails.
9. Do not use PostgreSQL.
10. Use SQLite throughout this version.
11. Connect every frontend page to the actual backend.
12. Implement proper authentication and permissions.
13. Handle loading, empty and error states.
14. Keep code modular and maintainable.
15. Add proper logging and error handling.
16. Provide clear setup instructions.
17. Include environment variable examples.
18. Never expose credentials.
19. Use realistic demo data only through a separate seed/demo mechanism.
20. Verify each feature before declaring it complete.

# 26. REQUIRED DELIVERABLES

At completion, provide:

1. Complete React frontend.
2. Complete FastAPI backend.
3. SQLite database implementation.
4. SQLAlchemy models.
5. Alembic migrations.
6. GitHub OAuth integration.
7. GitHub repository submission.
8. GitHub API synchronization.
9. GitHub App private repository authorization.
10. Internal task management.
11. ML anomaly detection engine.
12. Feature engineering module.
13. Evidence-based explanation engine.
14. Analytics dashboard.
15. Report generation.
16. Automated tests.
17. README documentation.
18. .env.example.
19. Frontend setup instructions.
20. Backend setup instructions.
21. Deployment instructions for Vercel and Render.

# 27. DEFINITION OF DONE

The application is complete only when the following workflow works end-to-end:

1. A student opens CollabTrace.
2. The student logs in using GitHub.
3. The student creates a team.
4. Other students join using an invitation code.
5. The team leader creates a project.
6. The team leader submits a GitHub repository URL.
7. CollabTrace verifies repository access.
8. The backend imports available GitHub activity.
9. Students create and complete internal tasks.
10. The backend processes both data sources.
11. The ML engine analyzes collaboration patterns.
12. The platform identifies unusual patterns where sufficient evidence exists.
13. The platform explains each finding using supporting evidence.
14. Team members can review their own activity.
15. The team leader can view authorized team analytics.
16. A project report can be generated and downloaded.

Every step must use real backend functionality and persistent SQLite storage.

---

## FINAL INSTRUCTION TO THE AI CODING AGENT

Before writing code, inspect the existing repository and understand its current structure.

If an existing project is available, preserve useful working code and integrate the new implementation without unnecessarily destroying existing functionality.

First create a detailed implementation plan and architecture. Then implement the application phase by phase.

Do not stop after generating the frontend.

Do not ask me to manually create missing files or write backend functions that you can implement yourself.

If GitHub credentials or application secrets are unavailable, implement the complete integration with clearly documented environment variables and provide a testable setup flow. Never pretend the integration is connected when credentials are missing.

After implementation:
- Run the frontend.
- Run the backend.
- Execute database migrations.
- Run automated tests.
- Fix errors.
- Verify the complete user journey.
- Document any remaining external configuration requirements.

Prioritize correctness, functional integration, security, explainable ML and a polished user experience.

**Build CollabTrace as a real collaboration intelligence product, not just another AI dashboard.**