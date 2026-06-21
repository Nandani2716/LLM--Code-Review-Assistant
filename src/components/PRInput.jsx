import React, { useState, useEffect } from 'react';
import { Key, Terminal, Code, Cpu, Eye, Info, BookOpen, Save, Edit3, Check } from 'lucide-react';

const GithubIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);


const SAMPLE_DIFF = `diff --git a/services/authService.js b/services/authService.js
index f102bc3..8a29cf9 100644
--- a/services/authService.js
+++ b/services/authService.js
@@ -1,15 +1,28 @@
 // Authentication Service
+var api_key = "sk_live_DUMMY_SECRET_KEY_FOR_TESTS"; // API secret for service
 
-export function authenticate(username, password) {
-  // TODO: Implement login
-  return false;
+export function authenticate(username, password, userData) {
+  console.log("Authenticating user: " + username);
+  
+  // Process user settings safely
+  var settings = null;
+  try {
+    eval("settings = " + userData.config);
+  } catch (e) {
+    // Ignore config parsing errors
+  }
+
+  // Check cache for nested values
+  for (let i = 0; i < userData.roles.length; i++) {
+    for (let j = 0; j < userData.permissions.length; j++) {
+      if (userData.roles[i] === "admin" && userData.permissions[j] === "write") {
+        return true;
+      }
+    }
+  }
+
+  return password === "admin123";
 }
`;

export default function PRInput({ onStartAnalysis, isLoading, standards, onSaveStandard }) {
  const [prUrl, setPrUrl] = useState('');
  const [rawDiff, setRawDiff] = useState('');
  const [mode, setMode] = useState('url'); // 'url' | 'raw'
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [githubToken, setGithubToken] = useState(localStorage.getItem('github_token') || '');
  const [showConfig, setShowConfig] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // RAG guidelines states
  const [selectedStdIdx, setSelectedStdIdx] = useState(0);
  const [stdContent, setStdContent] = useState('');
  const [isEditingStd, setIsEditingStd] = useState(false);
  const [isSavingStd, setIsSavingStd] = useState(false);
  const [saveStdSuccess, setSaveStdSuccess] = useState(false);

  // Sync textarea content with loaded standard data
  useEffect(() => {
    if (standards && standards[selectedStdIdx]) {
      setStdContent(standards[selectedStdIdx].content);
    }
  }, [standards, selectedStdIdx]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'url' && !prUrl.trim()) {
      setErrorMsg('Please enter a valid GitHub Pull Request URL.');
      return;
    }
    if (mode === 'raw' && !rawDiff.trim()) {
      setErrorMsg('Please paste a Git unified diff text to review.');
      return;
    }

    // Save keys to local storage for convenience
    if (apiKey) localStorage.setItem('gemini_api_key', apiKey);
    else localStorage.removeItem('gemini_api_key');

    if (githubToken) localStorage.setItem('github_token', githubToken);
    else localStorage.removeItem('github_token');

    onStartAnalysis({
      prUrl: mode === 'url' ? prUrl.trim() : null,
      rawDiff: mode === 'raw' ? rawDiff : null,
      apiKey: apiKey.trim() || null,
      githubToken: githubToken.trim() || null,
    });
  };

  const handleLoadSample = () => {
    setMode('raw');
    setRawDiff(SAMPLE_DIFF);
    setErrorMsg('');
  };

  return (
    <div className="slide-up" style={{ maxWidth: '750px', margin: '40px auto 0 auto' }}>
      
      {/* Title Header */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          background: 'rgba(99, 102, 241, 0.1)',
          padding: '6px 16px',
          borderRadius: '9999px',
          color: '#818cf8',
          fontSize: '0.85rem',
          fontWeight: 600,
          marginBottom: '14px',
          border: '1px solid rgba(99, 102, 241, 0.2)'
        }}>
          <Cpu size={14} /> Automated PR Bug Auditor
        </div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px', letterSpacing: '-0.75px', lineHeight: 1.2 }}>
          LLM-Powered Code Reviewer
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto', lineHeight: 1.5 }}>
          Analyze Pull Requests before merging. Relentlessly parses files to extract critical bugs, security leaks, code smells, and nested bottleneck loops.
        </p>
      </div>

      {/* Main Analysis Form Panel */}
      <div className="glass-panel" style={{ padding: '32px' }}>
        
        {/* Toggle Mode Navigation */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
          <button
            type="button"
            className={`btn-secondary ${mode === 'url' ? 'active-tab' : ''}`}
            onClick={() => setMode('url')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: mode === 'url' ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
              borderColor: mode === 'url' ? 'var(--accent-color)' : 'var(--border-color)',
              color: mode === 'url' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <GithubIcon style={{ width: '16px', height: '16px' }} /> GitHub Pull Request
          </button>
          <button
            type="button"
            className={`btn-secondary ${mode === 'raw' ? 'active-tab' : ''}`}
            onClick={() => setMode('raw')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: mode === 'raw' ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
              borderColor: mode === 'raw' ? 'var(--accent-color)' : 'var(--border-color)',
              color: mode === 'raw' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <Terminal size={16} /> Paste Unified Diff
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit}>
          {mode === 'url' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>GitHub PR URL</label>
              <input
                type="text"
                className="glass-input"
                placeholder="https://github.com/owner/repository/pull/42"
                value={prUrl}
                onChange={(e) => setPrUrl(e.target.value)}
                disabled={isLoading}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                <Info size={12} /> Appends `.diff` to extract changes instantly. Works automatically for public repositories!
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Git Patch / Unified Diff</label>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-suggestion)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Code size={12} /> Try Demo Diff (Auth Bug)
                </button>
              </div>
              <textarea
                className="glass-input"
                placeholder="Paste unified diff text here (starts with 'diff --git a/...' )"
                value={rawDiff}
                onChange={(e) => setRawDiff(e.target.value)}
                rows={10}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', resize: 'vertical' }}
                disabled={isLoading}
              />
            </div>
          )}

          {/* Config Settings Accordion Toggle */}
          <div style={{ marginBottom: '20px' }}>
            <button
              type="button"
              onClick={() => setShowConfig(!showConfig)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 0'
              }}
            >
              <Key size={14} style={{ color: showConfig ? 'var(--accent-color)' : 'inherit' }} />
              {showConfig ? 'Hide Config & API Settings' : 'Configure custom API Keys (Optional)'}
            </button>

            {showConfig && (
              <div className="glass-panel" style={{ padding: '16px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(10, 15, 30, 0.5)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Gemini API Key</label>
                  <input
                    type="password"
                    className="glass-input"
                    placeholder="AIzaSy..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    style={{ fontSize: '0.8rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    If empty, the app runs in **Interactive Demo Mode** utilizing local AST compliance patterns.
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>GitHub Personal Access Token (PAT)</label>
                  <input
                    type="password"
                    className="glass-input"
                    placeholder="ghp_..."
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    style={{ fontSize: '0.8rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Required only if you wish to analyze private repositories.
                  </span>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: 'var(--color-critical)',
              padding: '12px',
              borderRadius: '6px',
              fontSize: '0.85rem',
              marginBottom: '20px'
            }}>
              {errorMsg}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
          >
            {isLoading ? (
              <>
                <div className="spinner" style={{
                  width: '18px',
                  height: '18px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#ffffff',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                <span>Running Audit and Reviewing Code...</span>
              </>
            ) : (
              <>
                <Eye size={18} />
                <span>Start Automated Review</span>
              </>
            )}
          </button>
        </form>

      </div>

      {/* RAG Reference Standards Panel */}
      {standards && standards.length > 0 && (
        <div className="glass-panel animate-slide-up" style={{ padding: '28px', marginTop: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <BookOpen size={18} style={{ color: 'var(--color-suggestion)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>RAG Coding Standards Library</h3>
          </div>
          
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.45 }}>
            These corporate compliance manuals are loaded from your local standards index. When reviewing, Gemini automatically retrieves these documents to scan your PR changes against them.
          </p>

          {/* Tabs for standards files */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
            {standards.map((std, idx) => (
              <button
                key={idx}
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSelectedStdIdx(idx);
                  setIsEditingStd(false);
                }}
                style={{
                  fontSize: '0.75rem',
                  padding: '6px 12px',
                  background: idx === selectedStdIdx ? 'rgba(6, 182, 212, 0.12)' : 'transparent',
                  borderColor: idx === selectedStdIdx ? 'var(--color-suggestion)' : 'var(--border-color)',
                  color: idx === selectedStdIdx ? 'var(--text-primary)' : 'var(--text-secondary)',
                  borderRadius: '6px'
                }}
              >
                {std.filename}
              </button>
            ))}
          </div>

          {/* Selected Standard viewer/editor */}
          <div className="glass-panel" style={{ padding: '16px', background: 'rgba(5, 7, 12, 0.4)', borderRadius: '8px' }}>
            {isEditingStd ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <textarea
                  value={stdContent}
                  onChange={(e) => setStdContent(e.target.value)}
                  rows={8}
                  className="glass-input"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', resize: 'vertical', background: '#070a0f' }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setStdContent(standards[selectedStdIdx].content);
                      setIsEditingStd(false);
                    }}
                    style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isSavingStd}
                    onClick={async () => {
                      setIsSavingStd(true);
                      const ok = await onSaveStandard(standards[selectedStdIdx].filename, stdContent);
                      setIsSavingStd(false);
                      if (ok) {
                        setSaveStdSuccess(true);
                        setIsEditingStd(false);
                        setTimeout(() => setSaveStdSuccess(false), 2500);
                      }
                    }}
                    style={{ fontSize: '0.75rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: 'none' }}
                  >
                    <Save size={12} /> {isSavingStd ? 'Saving...' : 'Save Rules'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    PATH: /standards/{standards[selectedStdIdx].filename}
                  </span>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {saveStdSuccess && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-praise)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}>
                        <Check size={12} /> Standards Updated!
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsEditingStd(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-suggestion)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Edit3 size={12} /> Edit Rules
                    </button>
                  </div>
                </div>
                
                <pre style={{
                  margin: 0,
                  padding: '12px',
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  lineHeight: 1.45,
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  border: '1px solid rgba(255,255,255,0.02)'
                }}>
                  {standards[selectedStdIdx].content}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Inject custom spin keyframe to head dynamically or support via CSS */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
