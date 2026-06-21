# Antigravity PR Reviewer - LLM-Powered Code Auditor with RAG

An automated code reviewer powered by Google Gemini. It acts as the first line of defense before human code reviews by scanning PR changes, mapping line-by-line defects, and checking code against **custom RAG-based compliance standards**.

---

## 🌟 Key Features

* **RAG-based Compliance Manuals**: Enforces custom coding standards (e.g. React hook rules, security guidelines) by feeding Markdown compliance guidelines into the model context.
* **Interactive Code Diff Viewer**: Displays code additions (`+`) and deletions (`-`) with inline defect comment overlays directly beneath the relevant code lines.
* **Inline discussion chats**: Click *"Discuss fix with AI"* underneath any code issue to ask follow-up questions to the Reviewer Copilot.
* **Global AI PR Copilot**: Side chat drawer to ask questions about the entire pull request, draft summaries, or generate LGTM remarks.
* **Smart Mock Reviewer Fallback**: Heuristic analysis mode that evaluates code patterns locally if no API key is specified, allowing instant testing.
* **Premium Glassmorphic Design**: Dark-mode user interface utilizing modern layout styles and responsive styling.

---

## ⚙️ Technology Stack

* **Backend**: Node.js, Express, Google Gemini API (`@google/generative-ai`)
* **Frontend**: React (Vite), Vanilla CSS, Lucide Icons
* **Workflow**: Unified diff parsing, Context-Window RAG, inline discussion tracking

---

## 🚀 Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (v18+) installed.

### Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   git clone https://github.com/Nandani2716/LLM--Code-Review-Assistant.git
   cd LLM--Code-Review-Assistant
   ```

2. Install the project dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory:
   ```env
   # Google Gemini API Key (Optional: Leave empty to run in Local Heuristic Demo Mode)
   GEMINI_API_KEY=your_gemini_api_key

   # Backend Port
   PORT=5000
   ```

### Running the App

Start both the backend server and the frontend development server concurrently:
```bash
npm run dev
```

Open your browser and navigate to:
👉 **http://localhost:5173/**
