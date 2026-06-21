import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Perform AI review on a structured file diff, cross-referencing RAG standards.
 * @param {Object} file The parsed file diff object.
 * @param {string} apiKey Gemini API key (optional, can fall back to env or mock)
 * @param {string} standardsText The compliance guidelines loaded via RAG
 * @returns {Promise<Object>} Object containing array of findings and metadata.
 */
export async function reviewFile(file, apiKey, standardsText) {
  const activeKey = apiKey || process.env.GEMINI_API_KEY;

  if (!activeKey) {
    // Return mock review findings referencing standard guidelines
    return runMockReview(file);
  }

  try {
    const genAI = new GoogleGenerativeAI(activeKey);
    // Use gemini-1.5-flash as the default fast & cost-efficient model
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    // Construct the diff representation
    let diffText = '';
    file.chunks.forEach(chunk => {
      diffText += `${chunk.content}\n`;
      chunk.changes.forEach(change => {
        diffText += `${change.content}\n`;
      });
    });

    const prompt = `
You are a Senior Staff Software Engineer and PR reviewer. Review the following code diff for the file "${file.to}".
Identify and highlight critical logic bugs, performance problems, security vulnerabilities, code readability issues, or missing error handling.
Do NOT give comments on trivial things like style preferences (e.g. spaces vs tabs, missing semicolons) unless it causes real syntax/runtime errors.
If the code changes look great and follow best practices, feel free to add a "praise" comment.

=== COMPLIANCE & CODING STANDARDS (RAG SOURCE) ===
You MUST evaluate the code changes specifically against the following reference guidelines. If any line violates these rules, create a 'critical' or 'warning' finding, cite the specific guideline file and rule violated, and propose a standard-conforming fix:
${standardsText || "No custom guidelines uploaded. Follow standard industry conventions."}
==================================================

Provide your review findings strictly in JSON format.
The JSON must be an object with the following structure:
{
  "findings": [
    {
      "line": 15, // The line number in the *new* file (the '+' line or unchanged line in new file) where this finding applies. It MUST correspond to a valid line number in the new file. If it applies to the overall file rather than a specific line, set to null.
      "severity": "critical" | "warning" | "suggestion" | "praise",
      "title": "Short title describing the finding",
      "message": "Detailed markdown explanation of the bug, issue, or rule violation, citing which standard section was violated.",
      "codeSnippet": "Optional refactored code snippet that fixes the issue"
    }
  ]
}

Here is the diff:
${diffText}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    try {
      const parsedData = JSON.parse(text);
      return {
        file: file.to,
        findings: parsedData.findings || [],
        mode: 'gemini'
      };
    } catch (e) {
      console.error("Failed to parse Gemini response as JSON:", text, e);
      return {
        file: file.to,
        findings: [{
          line: null,
          severity: 'warning',
          title: 'Review Parsing Error',
          message: 'Gemini generated a review, but the response could not be parsed as structured JSON. Raw output: ' + text
        }],
        mode: 'gemini-fallback'
      };
    }
  } catch (error) {
    console.error("Gemini API call failed:", error);
    return {
      file: file.to,
      findings: [{
        line: null,
        severity: 'critical',
        title: 'Gemini API Error',
        message: `Failed to query Gemini API: ${error.message}. Please verify your API key.`
      }],
      mode: 'error'
    };
  }
}

/**
 * Handles conversational follow-up questions about a specific code comment.
 */
export async function chatAboutComment(commentText, codeContext, userMessage, chatHistory, apiKey) {
  const activeKey = apiKey || process.env.GEMINI_API_KEY;

  if (!activeKey) {
    return {
      message: `[MOCK REPLY] I see you are asking about: "${userMessage}".\n\nTo resolve this issue in the code, make sure to follow the active standards. Standard guidelines require block-scoped variables, safety checks on user-supplied variables, parameterization, and handling exceptions rather than swallowing them. Configure a real Gemini API Key to chat interactively with the AI!`,
      mode: 'mock'
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(activeKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Format chat history
    const historyPrompt = chatHistory.map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n');

    const prompt = `
You are a helpful AI Code Review Assistant. A user is asking a follow-up question on a code review comment you made, which is informed by the reference coding guidelines.

Code context (diff segment and standards reference):
\`\`\`
${codeContext}
\`\`\`

Original AI Review Finding:
"${commentText}"

Conversation History:
${historyPrompt}

User's new message:
"${userMessage}"

Provide a helpful, technical explanation referencing how the code can align with the loaded standards. If code snippets are helpful, output them in markdown syntax.
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return {
      message: response.text(),
      mode: 'gemini'
    };
  } catch (error) {
    console.error("Gemini Chat failed:", error);
    return {
      message: `Error communicating with Gemini: ${error.message}`,
      mode: 'error'
    };
  }
}

/**
 * Mock reviewer implementation for local testing.
 * Scans the diff lines and creates smart simulated comments linked to standards/ files.
 */
function runMockReview(file) {
  const findings = [];
  let additionsCount = 0;
  
  file.chunks.forEach(chunk => {
    chunk.changes.forEach(change => {
      if (change.type === 'add') {
        additionsCount++;
        const content = change.content.substring(1).trim(); // Remove leading '+'
        const lineNum = change.ln;

        // Security check (secrets.md Rule 1)
        if (content.includes('password') || content.includes('secret') || content.includes('apiKey') || content.includes('API_KEY')) {
          if (content.includes('=') && (content.includes('"') || content.includes("'"))) {
            findings.push({
              line: lineNum,
              severity: 'critical',
              title: '[VIOLATION: security.md (Rule 1)] Hardcoded Secret Warning',
              message: 'Detected what looks like a plain-text credential or API secret hardcoded in the source code. This directly violates **security.md Rule 1 (Credentials and Secrets)**, which forbids raw secrets in code repositories. Relocate this token to an environment variable.',
              codeSnippet: `// Use environment variable instead\nconst apiKey = process.env.API_KEY || "";`
            });
          }
        }

        // Eval check (secrets.md Rule 2)
        if (content.includes('eval(')) {
          findings.push({
            line: lineNum,
            severity: 'critical',
            title: '[VIOLATION: security.md (Rule 2)] Unsafe Execution (eval)',
            message: 'Using `eval()` executes arbitrary strings as code. This directly violates **security.md Rule 2 (Safe Code Execution)**, opening severe XSS or Remote Code Execution (RCE) vulnerabilities. Replace with safe parsing alternatives (e.g. `JSON.parse()`).',
            codeSnippet: `// Safe alternative\nconst data = JSON.parse(jsonString);`
          });
        }

        // Debug output check
        if (content.includes('console.log(')) {
          findings.push({
            line: lineNum,
            severity: 'warning',
            title: 'Production Console Statement',
            message: 'Leaving console logging in production code can bloat log outputs and leak internal stack details to client inspectors. Consider removing this prior to merging.',
            codeSnippet: `// Consider removing or using logger\n// logger.info("Debug message");`
          });
        }

        // Var check (react.md Rule 1)
        if (content.startsWith('var ') || content.includes(' var ')) {
          findings.push({
            line: lineNum,
            severity: 'suggestion',
            title: '[VIOLATION: react.md (Rule 1)] Block-Scoped Variables Required',
            message: 'Using `var` declares variables with function scope instead of block scope. This violates **react.md Rule 1 (Variable Declarations)**. Use modern `const` or `let` to maintain scoped clarity and avoid hoisting anomalies.',
            codeSnippet: `const value = 42;\nlet counter = 0;`
          });
        }

        // Performance loop check
        if (content.includes('for') && (content.includes('.map') || content.includes('.forEach') || content.includes('for'))) {
          if (content.includes('nested') || additionsCount > 10) {
            findings.push({
              line: lineNum,
              severity: 'warning',
              title: 'Nested Iteration Complexity',
              message: 'Detected nested loop iteration. This can escalate time complexity to O(N^2). Inspect if this can be optimized using a Hash Map index to achieve O(N) performance.',
            });
          }
        }

        // Catch block error suppression (secrets.md Rule 4)
        if (content.includes('catch') && content.includes('{') && content.includes('}')) {
          findings.push({
            line: lineNum,
            severity: 'warning',
            title: '[VIOLATION: security.md (Rule 4)] Empty Catch Exception Block',
            message: 'Catching an exception and completely swallowing it without re-throwing or logging violates **security.md Rule 4 (Error Logging & Exception Handling)**. Please log the error or handle it gracefully.',
            codeSnippet: `catch (error) {\n  console.error("Failed operation:", error);\n  // Handle or rethrow\n}`
          });
        }
      }
    });
  });

  // If no issues were found, add a praise finding
  if (findings.length === 0) {
    findings.push({
      line: null,
      severity: 'praise',
      title: 'Excellent Code Quality!',
      message: `Reviewed changes in \`${file.to}\`. No anti-patterns, security issues, or performance bottlenecks were detected. The changes are clean and follow excellent style conventions.`
    });
  }

  return {
    file: file.to,
    findings,
    mode: 'mock'
  };
}

