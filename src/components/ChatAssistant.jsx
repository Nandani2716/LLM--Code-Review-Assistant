import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, MessageSquare, ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';

export default function ChatAssistant({ summary, findings, apiKey }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I've audited this PR and compiled **${findings.length} findings** across **${summary.totalFiles} files**. \n\nYou can ask me specific questions about code safety, request custom refactorings, or click one of the quick suggestions below.`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text || !text.trim()) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    // Build overall PR context to feed to Gemini
    const prContext = `
PR Review Summary:
- Total Files Reviewed: ${summary.totalFiles}
- Health Score: ${summary.score}/100
- Critical Bugs: ${summary.critical}
- Warnings: ${summary.warning}
- Suggestions: ${summary.suggestion}
- Praises: ${summary.praise}

Findings List:
${findings.map((f, i) => `${i + 1}. [${f.severity.toUpperCase()}] in ${f.file} line ${f.line || 'overall'}: ${f.title} - ${f.message}`).join('\n')}
`;

    try {
      const response = await fetch('/api/chat-comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          commentText: 'General discussion about the entire PR and findings checklist.',
          codeContext: prContext,
          userMessage: text,
          chatHistory: messages.slice(1), // omit the initial welcome message to keep prompt small
          apiKey
        })
      });

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Apologies, I encountered an error answering your PR inquiry.' }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    {
      label: 'Draft PR Summary',
      icon: <FileText size={12} />,
      text: 'Draft a professional markdown pull request description summarizing the changes and safety assessment.'
    },
    {
      label: 'List Critical Bugs',
      icon: <ShieldAlert size={12} style={{ color: 'var(--color-critical)' }} />,
      text: 'Explain all Critical and Warning level issues in this PR and how to resolve them.'
    },
    {
      label: 'Generate LGTM Comment',
      icon: <CheckCircle2 size={12} style={{ color: 'var(--color-praise)' }} />,
      text: 'Draft a short, encouraging PR comment I can post to approve or review this pull request.'
    }
  ];

  return (
    <div className="glass-panel" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      background: 'rgba(10, 15, 30, 0.7)',
      border: '1px solid var(--border-color)',
      borderRadius: '12px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'rgba(255, 255, 255, 0.02)'
      }}>
        <Sparkles size={16} style={{ color: '#818cf8' }} />
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>AI PR Review Copilot</span>
      </div>

      {/* Messages list */}
      <div style={{
        flex: 1,
        padding: '16px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        {messages.map((msg, index) => (
          <div key={index} style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '90%'
          }}>
            <span style={{
              fontSize: '0.65rem',
              color: 'var(--text-muted)',
              fontWeight: 600,
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start'
            }}>
              {msg.role === 'user' ? 'You' : 'Reviewer Bot'}
            </span>
            <div style={{
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '0.8rem',
              lineHeight: 1.45,
              background: msg.role === 'user' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              border: msg.role === 'user' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border-color)',
              color: msg.role === 'user' ? '#e0e7ff' : 'var(--text-secondary)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            <div className="spinner" style={{
              width: '12px',
              height: '12px',
              border: '1.5px solid rgba(255,255,255,0.2)',
              borderTopColor: '#818cf8',
              borderRadius: '50%',
              animation: 'spin 0.6s linear infinite'
            }} />
            <span>AI Reviewer is thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      {messages.length === 1 && (
        <div style={{ padding: '0 16px 8px 16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>QUICK INQUIRIES</span>
          {quickPrompts.map((p, i) => (
            <button
              key={i}
              onClick={() => handleSend(p.text)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                color: 'var(--text-secondary)',
                fontSize: '0.75rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all var(--transition-fast)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
                e.currentTarget.style.background = 'rgba(99, 102, 241, 0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
              }}
            >
              {p.icon}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Footer Chat Input */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border-color)',
        background: 'rgba(0, 0, 0, 0.2)',
        display: 'flex',
        gap: '8px'
      }}>
        <input
          type="text"
          placeholder="Ask a question about the PR..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="glass-input"
          style={{ flex: 1, fontSize: '0.8rem', padding: '8px 12px' }}
          disabled={loading}
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
          className="btn-primary"
          style={{
            padding: '0 14px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'none'
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
