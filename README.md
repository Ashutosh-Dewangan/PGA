<div align="center">
  <img src="frontend/public/brand/pga-logo-full.png" alt="PGA Logo" width="180" />

  # PGA – Personal Guides for All

  **A personal guidance and productivity platform.**

  <p>
    <a href="https://pga-personalguidesforall.vercel.app">Live Demo</a> |
    <a href="https://github.com/Ashutosh-Dewangan/PGA">GitHub Repository</a>
  </p>
</div>

---

## About the Project

PGA (Personal Guides for All) is a personal guidance and productivity platform designed to bring personal organisation, self-reflection, goal management, and AI-powered assistance into one place.

The platform aims to provide users with a structured environment to organise their everyday activities, reflect on their experiences, track personal progress, and work towards meaningful goals.

Rather than focusing on a single aspect of personal development, PGA combines multiple tools into one integrated platform.

## Key Features

### 1. AI Companion
- AI-powered conversational assistance.
- Context-aware responses using Gemini.
- Optional personal context for more relevant conversations.

### 2. Daily Planner
- Organise daily activities and tasks.
- Manage planned activities in one place.
- Track everyday progress.

### 3. My Space
- Personal journaling.
- Notes management.
- Daily reflections.
- A dedicated space for personal thoughts and experiences.

### 4. Goals and Progress
- Create and manage personal goals.
- Track progress over time.
- Monitor mood and personal reflections.

### 5. Weekly Personal Insights
- Weekly progress summaries.
- Personal insights based on available user data.
- Optional mood and journal context.

### 6. Guided Journeys
- Structured personal development journeys.
- Guided activities and reflections.
- Progress tracking.

### 7. Music and Take a Break
- Curated music playlists.
- Integrated music experience.
- Dedicated break experience to step away from everyday tasks.

### 8. Additional Features
- User authentication.
- Google OAuth integration.
- Light and dark themes.
- Responsive interface.
- Personalised user settings.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | Supabase, PostgreSQL |
| Authentication | Supabase Auth, Google OAuth |
| AI Integration | Google Gemini API |
| Styling | CSS |
| Testing | Playwright, Axe-core |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## Architecture

PGA follows a frontend-backend architecture.

- **Frontend:** React application built using Vite.
- **Backend:** Express.js API responsible for protected server-side operations and AI integration.
- **Database:** Supabase PostgreSQL with user-specific Row Level Security policies.
- **Authentication:** Supabase Auth with support for Google OAuth.
- **AI:** Gemini API integrated through the backend.

User-specific data is protected using authentication and database-level Row Level Security (RLS).

## Project Structure

```text
PGA/
│
├── frontend/
│   ├── public/
│   │   └── brand/
│   └── src/
│
├── backend/
│   └── ...
│
├── e2e/
│   └── tests/
│
├── README.md
└── ...
```

## Local Setup

### Prerequisites

- Node.js
- npm
- Git
- Supabase account
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/Ashutosh-Dewangan/PGA.git
cd PGA
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables:

```env
NODE_ENV=development

SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

GEMINI_API_KEY=your_gemini_api_key

CORS_ORIGIN=http://localhost:5173
```

Use the exact variable names and any additional settings required by the backend configuration.

Start the backend:

```bash
npm start
```

### 3. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=http://localhost:5000/api
```

Set the API URL to match your backend's configured port.

Start the frontend:

```bash
npm run dev
```

### 4. Database Configuration

Configure your Supabase project and apply the SQL migrations in the `backend` or migration directory, in their intended order.

The migrations establish the application schema, user-specific data access, and Row Level Security policies.

## Testing

The project includes automated end-to-end testing using Playwright.

From the repository root, run:

```bash
npx playwright test
```

## Deployment

PGA is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database and Authentication:** Supabase

Live Application:

https://pga-personalguidesforall.vercel.app

## Privacy and Security

- Authentication-protected backend operations.
- User-specific database access through Row Level Security.
- Environment variables for sensitive configuration.
- Personal context sharing with AI is optional.
- Journal and mood context are not automatically included in AI conversations.

Never commit API keys, service-role keys, passwords, or environment files to the repository.

## Future Improvements

PGA is an evolving project. Future development will focus on improving the user experience, expanding intelligent assistance, enhancing personal insights, and introducing additional productivity and guidance capabilities.

## Author

**Ashutosh Dewangan**

Computer Science and Engineering Student  
National Institute of Technology, Raipur

[GitHub](https://github.com/Ashutosh-Dewangan)

---

<div align="center">
  Built with the intention of making personal guidance and everyday progress more accessible.
</div>