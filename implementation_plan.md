# LLM-Powered Pull Request Review Assistant

An automated PR review assistant that acts as the first line of defense before human code reviews. It analyzes PR diffs, highlights bugs, security holes, and performance issues, and displays them inside a premium, interactive web interface with inline code commenting and debug chat capabilities.

## User Review Required

> [!IMPORTANT]
> **Gemini API Key Required**: The application will require a `GEMINI_API_KEY` to be placed in a `.env` file (or entered through the UI in a settings pane) to query the Gemini API for code review.
> We will configure the backend to use `gemini-1.5-flash` or `gemini-2.5-flash` for fast, cost-efficient, and accurate code analysis.

> [!NOTE]
> **GitHub Token Optional**: Public PR diffs can be fetched without an API key (by appending `.diff` to the URL). For private repositories, a GitHub Personal Access Token (PAT) can be optionally supplied via the UI or `.env` file. Diffs can also be pasted manually.

---

## Proposed Architecture & Components

The application is built as a single unified project:
- **Backend (Express + Node.js)**: Responsible for fetching GitHub PR diffs, parsing unified diffs into a structured JSON representation, and orchestrating prompts to the Gemini API.
- **Frontend (Vite + React + Vanilla CSS)**: A premium, dark-mode, glassmorphic UI displaying the PR analysis. It features an interactive file tree, side-by-side or inline diff rendering, color-coded severity badges, and a chat sidebar to speak with the AI assistant.

```mermaid
graph TD
    User([User]) -->|Inputs PR URL or Diff| Frontend[React SPA Frontend]
    Frontend -->|POST /api/analyze| Backend[Express API Server]
    Backend -->|Fetch Diff| GitHub[GitHub API / Raw Diff]
    Backend -->|Parse Diff| DiffParser[Diff Parser Module]
    DiffParser -->|Structured JSON Diff| GeminiOrchestrator[Gemini Reviewer]
    GeminiOrchestrator -->|Analyze Hunks| GeminiAPI[Google Gemini API]
    GeminiAPI -->|Structured Findings JSON| GeminiOrchestrator
    GeminiOrchestrator -->|Synthesize Review JSON| Backend
    Backend -->|Return Analysis Data| Frontend
    Frontend -->|Render Diff & Inline Comments| User
```

---

## Proposed Changes

### [Backend Server]
A Node.js Express server to handle API routing, diff fetching, and Gemini LLM calls.

#### [NEW] [server/index.js](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/server/index.js)
The entry point for the Express backend. It sets up endpoints:
* `POST /api/analyze-pr`: Accepts a GitHub PR URL or raw diff string. Fetches the PR diff, parses it, passes chunks to Gemini, and returns structured findings.
* `POST /api/chat-comment`: Handles conversational follow-ups regarding a specific code finding/comment, using chat history.
* `POST /api/chat-general`: General conversational assistant about the entire PR context.

#### [NEW] [server/diffParser.js](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/server/diffParser.js)
A custom parser utility that takes a raw unified diff format (from Git/GitHub) and splits it into a structured array of files, line-by-line changes, and hunk ranges to allow accurate line mapping.

#### [NEW] [server/geminiService.js](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/server/geminiService.js)
Handles prompts to the Gemini API (`@google/generative-ai`). It formats the system instruction (directing it to review code like a Staff Software Engineer), structures the input hunks, and uses Gemini's JSON schema mode to guarantee structured output.

---

### [Frontend Client]
A modern React application built using Vite and styled with premium vanilla CSS.

#### [NEW] [index.html](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/index.html)
Main HTML file updated with Google Fonts (Inter, Fira Code) and title metadata.

#### [NEW] [vite.config.js](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/vite.config.js)
Vite configuration file, including an API proxy to transparently route `/api/*` requests to `http://localhost:5000`.

#### [NEW] [src/main.jsx](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/src/main.jsx)
React entry point.

#### [NEW] [src/index.css](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/src/index.css)
The core design system containing vanilla CSS variables, glassmorphic card classes, animatable glow highlights, animations, and custom scrollbar styles.

#### [NEW] [src/App.jsx](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/src/App.jsx)
Top-level component managing global state: active view (Input vs. Dashboard), active PR data, analysis results, API key configuration, and loading states.

#### [NEW] [src/components/PRInput.jsx](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/src/components/PRInput.jsx)
A premium layout for entering a GitHub PR URL (e.g. `https://github.com/owner/repo/pull/123`), pasting raw diff text, or configuring the API Key. Features smooth loading indicators and sample quick-select inputs.

#### [NEW] [src/components/Dashboard.jsx](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/src/components/Dashboard.jsx)
The main code review dashboard. It displays:
* **Metric Cards**: Number of files reviewed, AI Health Score (0-100), Critical bugs, Warnings, suggestions, and praises.
* **File Navigator**: A sidebar list of modified files, showing badge counts of findings for each file.
* **Diff Viewer**: Displays the selected file's unified diff with colored line backgrounds (red for deletions, green for additions) and renders Gemini's comments inline directly under the relevant code line.
* **Chat Console**: A persistent sidebar chat drawer where the user can query the AI about findings, request code refactoring, or ask for general clarification.

---

### [Configuration & Scripts]

#### [MODIFY] [package.json](file:///c:/Users/Nandani%20Shukla/OneDrive/Desktop/llm%20model/package.json)
Updated scripts to easily run the backend and frontend together using `concurrently`. Adds dependencies:
* Backend: `express`, `cors`, `dotenv`, `@google/generative-ai`
* Frontend: `lucide-react` (for sleek, premium icons)
* Dev: `concurrently`, `nodemon`

---

## Verification Plan

### Automated Verification
* Run code style linting and verify Express routes start successfully.
* Verify front-end assets build successfully with Vite (`npm run build`).

### Manual Verification
* Test fetching public PRs from GitHub (e.g., standard open-source PRs).
* Test pasting raw patch files manually.
* Validate inline code feedback displays exactly under the correct line.
* Verify follow-up chat on inline comments sends context correctly and displays AI replies.
* Verify responsive design across Desktop, Tablet, and Mobile sizes.
