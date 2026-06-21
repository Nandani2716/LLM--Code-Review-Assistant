import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseDiff } from './diffParser.js';
import { reviewFile, chatAboutComment } from './geminiService.js';

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' })); // Support large diff payloads

// File path helpers for standards folder
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STANDARDS_DIR = path.join(__dirname, '../standards');

/**
 * Reads coding standards markdown files from the standards/ directory.
 */
function readStandardsFromDisk() {
  try {
    if (!fs.existsSync(STANDARDS_DIR)) {
      fs.mkdirSync(STANDARDS_DIR, { recursive: true });
    }
    const files = fs.readdirSync(STANDARDS_DIR);
    const mdFiles = files.filter(f => f.endsWith('.md'));
    return mdFiles.map(f => {
      const content = fs.readFileSync(path.join(STANDARDS_DIR, f), 'utf-8');
      return {
        filename: f,
        title: f.replace('.md', '').toUpperCase() + ' Standards',
        content
      };
    });
  } catch (error) {
    console.error("Failed to read standards from disk:", error);
    return [];
  }
}

/**
 * Helper to fetch Git Diff from GitHub.
 * Attempts a public direct .diff fetch first, and falls back to authenticated API fetch.
 */
async function fetchGitHubDiff(prUrl, token) {
  const githubMatch = prUrl.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/i);
  if (!githubMatch) {
    throw new Error('Invalid GitHub PR URL. Must be in the format: https://github.com/owner/repo/pull/number');
  }
  
  const [_, owner, repo, prNumber] = githubMatch;
  
  // Method 1: Try direct public .diff URL fetch (doesn't need tokens for public repos)
  try {
    const rawDiffUrl = `https://github.com/${owner}/${repo}/pull/${prNumber}.diff`;
    const response = await fetch(rawDiffUrl);
    if (response.ok) {
      const text = await response.text();
      if (text && text.trim().startsWith('diff --git')) {
        return text;
      }
    }
  } catch (err) {
    console.warn("Direct public diff fetch failed, trying API fallback:", err.message);
  }

  // Method 2: API fetch with custom token if provided (works for private repos)
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`;
  const headers = {
    'Accept': 'application/vnd.github.v3.diff',
    'User-Agent': 'PR-Reviewer-App'
  };
  
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  const apiResponse = await fetch(apiUrl, { headers });
  if (!apiResponse.ok) {
    const statusText = apiResponse.statusText;
    const bodyText = await apiResponse.text();
    throw new Error(`GitHub API returned error ${apiResponse.status} (${statusText}): ${bodyText}`);
  }

  return await apiResponse.text();
}

/**
 * Route: GET /api/standards
 * Fetches all active RAG coding standard documents.
 */
app.get('/api/standards', (req, res) => {
  const standards = readStandardsFromDisk();
  res.json({ success: true, standards });
});

/**
 * Route: POST /api/standards
 * Saves or updates a coding standard markdown file.
 */
app.post('/api/standards', (req, res) => {
  const { filename, content } = req.body;
  if (!filename || !content) {
    return res.status(400).json({ error: 'Filename and content are required.' });
  }

  // Sanitize file path
  const safeFilename = path.basename(filename);
  if (!safeFilename.endsWith('.md')) {
    return res.status(400).json({ error: 'Only Markdown (.md) documents are allowed.' });
  }

  try {
    if (!fs.existsSync(STANDARDS_DIR)) {
      fs.mkdirSync(STANDARDS_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(STANDARDS_DIR, safeFilename), content, 'utf-8');
    res.json({ success: true, message: `Coding standard ${safeFilename} updated successfully.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to write coding standard to disk.' });
  }
});

/**
 * Route: POST /api/analyze-pr
 * Analyzes code changes in a GitHub PR URL or manually pasted diff text.
 */
app.post('/api/analyze-pr', async (req, res) => {
  const { prUrl, rawDiff, apiKey, githubToken } = req.body;

  try {
    let diffText = '';

    if (prUrl) {
      console.log(`Fetching diff for PR URL: ${prUrl}`);
      diffText = await fetchGitHubDiff(prUrl, githubToken);
    } else if (rawDiff) {
      console.log(`Using manually pasted diff`);
      diffText = rawDiff;
    } else {
      return res.status(400).json({ error: 'Please provide either a GitHub PR URL or a raw Git diff.' });
    }

    if (!diffText || diffText.trim() === '') {
      return res.status(400).json({ error: 'The retrieved diff was empty or invalid.' });
    }

    // Parse diff into structured JSON
    const parsedFiles = parseDiff(diffText);
    
    if (parsedFiles.length === 0) {
      return res.status(400).json({ 
        error: 'No files or hunks could be parsed from the diff. Ensure it is a valid Git unified diff format.' 
      });
    }

    // Load active RAG coding standards text
    const activeStandards = readStandardsFromDisk();
    const standardsText = activeStandards
      .map(s => `=== COMPLIANCE RULEBOOK [${s.filename}] ===\n${s.content}`)
      .join('\n\n');

    // Analyze each file in the diff
    console.log(`Analyzing ${parsedFiles.length} files with RAG standards...`);
    const reviewPromises = parsedFiles.map(file => reviewFile(file, apiKey, standardsText));
    const reviewResults = await Promise.all(reviewPromises);

    // Aggregate findings and calculate scores/stats
    let criticalCount = 0;
    let warningCount = 0;
    let suggestionCount = 0;
    let praiseCount = 0;
    const allFindings = [];

    reviewResults.forEach(res => {
      if (res.findings) {
        res.findings.forEach(finding => {
          // Normalize findings to attach file name
          const normalized = {
            ...finding,
            file: res.file
          };
          allFindings.push(normalized);

          if (finding.severity === 'critical') criticalCount++;
          else if (finding.severity === 'warning') warningCount++;
          else if (finding.severity === 'suggestion') suggestionCount++;
          else if (finding.severity === 'praise') praiseCount++;
        });
      }
    });

    // Calculate a premium "AI Safety / Quality Score"
    // Starts at 100, drops by 15 for each critical, 5 for each warning, 1 for suggestion. Praises don't affect negatively. Min score is 10.
    const penalty = (criticalCount * 15) + (warningCount * 5) + (suggestionCount * 1);
    const score = Math.max(10, Math.min(100, 100 - penalty));

    const analysisMode = reviewResults[0]?.mode || 'mock';

    res.json({
      success: true,
      files: parsedFiles,
      findings: allFindings,
      summary: {
        totalFiles: parsedFiles.length,
        critical: criticalCount,
        warning: warningCount,
        suggestion: suggestionCount,
        praise: praiseCount,
        score
      },
      mode: analysisMode
    });

  } catch (error) {
    console.error('Error during PR analysis:', error);
    res.status(500).json({ error: error.message || 'An error occurred while analyzing the Pull Request.' });
  }
});

/**
 * Route: POST /api/chat-comment
 * Handles sub-chats relating to a specific comment/finding or general PR chats.
 */
app.post('/api/chat-comment', async (req, res) => {
  const { commentText, codeContext, userMessage, chatHistory, apiKey } = req.body;

  if (!userMessage) {
    return res.status(400).json({ error: 'User message is required for chatting.' });
  }

  // Load and enrich RAG guidelines context
  const activeStandards = readStandardsFromDisk();
  const standardsText = activeStandards
    .map(s => `Compliance Standard Guideline [${s.filename}]:\n${s.content}`)
    .join('\n\n');

  const enrichedContext = `${codeContext}\n\n[Active Coding Standards / Reference Guide]:\n${standardsText}`;

  try {
    const result = await chatAboutComment(commentText, enrichedContext, userMessage, chatHistory || [], apiKey);
    res.json(result);
  } catch (error) {
    console.error('Error in chat comment:', error);
    res.status(500).json({ error: error.message || 'Error executing comment follow-up chat.' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`PR Review Server running on http://localhost:${PORT}`);
});

