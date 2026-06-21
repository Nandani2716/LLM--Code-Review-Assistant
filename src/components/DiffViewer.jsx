import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, Lightbulb, Heart, Copy, Check, MessageSquare, Send } from 'lucide-react';

export default function DiffViewer({ file, findings, onCommentChat, apiKey }) {
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [discussingIndex, setDiscussingIndex] = useState(null);
  const [chats, setChats] = useState({}); // { findingIndex: [{role: 'user', content: ''}, {role: 'assistant', content: ''}] }
  const [chatInputs, setChatInputs] = useState({}); // { findingIndex: '' }
  const [chatLoading, setChatLoading] = useState({}); // { findingIndex: false }

  const handleCopyCode = (code, index) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return <ShieldAlert size={16} style={{ color: 'var(--color-critical)' }} />;
      case 'warning': return <AlertTriangle size={16} style={{ color: 'var(--color-warning)' }} />;
      case 'suggestion': return <Lightbulb size={16} style={{ color: 'var(--color-suggestion)' }} />;
      case 'praise': return <Heart size={16} style={{ color: 'var(--color-praise)' }} />;
      default: return null;
    }
  };

  const handleSendChat = async (findingIndex, finding) => {
    const messageText = chatInputs[findingIndex];
    if (!messageText || !messageText.trim()) return;

    // Clear input
    setChatInputs(prev => ({ ...prev, [findingIndex]: '' }));
    
    // Add user message to history
    const currentChat = chats[findingIndex] || [];
    const newChat = [...currentChat, { role: 'user', content: messageText }];
    setChats(prev => ({ ...prev, [findingIndex]: newChat }));
    setChatLoading(prev => ({ ...prev, [findingIndex]: true }));

    // Extract code context to help Gemini answer
    const context = `File: ${file.to}\nFinding line: ${finding.line}\nFinding: ${finding.title} - ${finding.message}`;

    try {
      const response = await fetch('/api/chat-comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          commentText: finding.message,
          codeContext: context,
          userMessage: messageText,
          chatHistory: currentChat,
          apiKey
        })
      });
      
      const data = await response.json();
      
      setChats(prev => ({
        ...prev,
        [findingIndex]: [...newChat, { role: 'assistant', content: data.message }]
      }));
    } catch (err) {
      console.error(err);
      setChats(prev => ({
        ...prev,
        [findingIndex]: [...newChat, { role: 'assistant', content: 'Failed to communicate with AI server.' }]
      }));
    } finally {
      setChatLoading(prev => ({ ...prev, [findingIndex]: false }));
    }
  };

  // Helper to check if a change matches the finding line
  const getFindingsForLine = (change) => {
    const checkLine = change.type === 'add' ? change.ln : (change.type === 'normal' ? change.ln2 : null);
    if (checkLine === null) return [];
    return findings.filter(f => f.file === file.to && f.line === checkLine);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
      
      {/* File Header */}
      <div style={{
        padding: '12px 18px',
        background: 'rgba(255,255,255,0.02)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{file.to}</span>
          {file.from !== file.to && file.from !== '/dev/null' && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>renamed from {file.from}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px', fontSize: '0.75rem' }}>
          <span style={{ color: 'var(--color-praise)' }}>+{file.additions} lines</span>
          <span style={{ color: 'var(--color-critical)' }}>-{file.deletions} lines</span>
        </div>
      </div>

      {/* Code diff list */}
      <div style={{ overflowX: 'auto', background: '#0a0d16' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '50px' }} />
            <col style={{ width: '50px' }} />
            <col style={{ width: '30px' }} />
            <col />
          </colgroup>
          <tbody>
            {file.chunks.map((chunk, chunkIdx) => (
              <React.Fragment key={chunkIdx}>
                {/* Hunk Header Line */}
                <tr style={{ background: 'rgba(30, 41, 59, 0.4)', color: 'var(--text-muted)', userSelect: 'none' }}>
                  <td colSpan={3} style={{
                    textAlign: 'center',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    borderRight: '1px solid var(--border-color)',
                    padding: '4px 0'
                  }}>
                    ...
                  </td>
                  <td className="code-mono" style={{ padding: '4px 12px', fontSize: '0.75rem', color: '#818cf8', opacity: 0.8 }}>
                    {chunk.content}
                  </td>
                </tr>

                {/* Hunk Line Iteration */}
                {chunk.changes.map((change, changeIdx) => {
                  const lineFindings = getFindingsForLine(change);
                  let rowBg = 'var(--diff-normal-bg)';
                  let numBg1 = 'var(--diff-normal-num-bg)';
                  let numBg2 = 'var(--diff-normal-num-bg)';
                  let prefix = ' ';
                  let codeColor = 'var(--text-primary)';

                  if (change.type === 'add') {
                    rowBg = 'var(--diff-add-bg)';
                    numBg1 = 'rgba(16, 185, 129, 0.05)';
                    numBg2 = 'var(--diff-add-num-bg)';
                    prefix = '+';
                    codeColor = '#a7f3d0';
                  } else if (change.type === 'del') {
                    rowBg = 'var(--diff-del-bg)';
                    numBg1 = 'var(--diff-del-num-bg)';
                    numBg2 = 'rgba(239, 68, 68, 0.03)';
                    prefix = '-';
                    codeColor = '#fecdd3';
                  }

                  return (
                    <React.Fragment key={changeIdx}>
                      <tr style={{ background: rowBg, borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                        {/* Line number old */}
                        <td className="code-mono" style={{
                          background: numBg1,
                          color: 'var(--text-muted)',
                          textAlign: 'right',
                          paddingRight: '8px',
                          userSelect: 'none',
                          fontSize: '0.75rem',
                          borderRight: '1px solid var(--border-color)',
                          opacity: change.type === 'add' ? 0.3 : 0.7
                        }}>
                          {change.type === 'add' ? '' : (change.type === 'del' ? change.ln : change.ln1)}
                        </td>
                        
                        {/* Line number new */}
                        <td className="code-mono" style={{
                          background: numBg2,
                          color: 'var(--text-muted)',
                          textAlign: 'right',
                          paddingRight: '8px',
                          userSelect: 'none',
                          fontSize: '0.75rem',
                          borderRight: '1px solid var(--border-color)',
                          opacity: change.type === 'del' ? 0.3 : 0.7
                        }}>
                          {change.type === 'del' ? '' : (change.type === 'add' ? change.ln : change.ln2)}
                        </td>

                        {/* Plus / Minus prefix */}
                        <td className="code-mono" style={{
                          textAlign: 'center',
                          color: change.type === 'add' ? '#10b981' : (change.type === 'del' ? '#ef4444' : 'var(--text-muted)'),
                          userSelect: 'none',
                          fontSize: '0.8rem',
                          fontWeight: 'bold',
                          opacity: 0.8
                        }}>
                          {prefix}
                        </td>

                        {/* Code text content */}
                        <td className="code-mono" style={{
                          padding: '3px 12px',
                          color: codeColor,
                          whiteSpace: 'pre',
                          wordBreak: 'break-all'
                        }}>
                          {change.content.substring(1)}
                        </td>
                      </tr>

                      {/* Render Findings inline under the code row */}
                      {lineFindings.map((finding, fIdx) => {
                        const findingGlobalIndex = `${file.to}-${change.ln || 'overall'}-${finding.title}`;
                        const isDiscussing = discussingIndex === findingGlobalIndex;
                        const messageHistory = chats[findingGlobalIndex] || [];
                        const isChatLoading = chatLoading[findingGlobalIndex];

                        let severityClass = 'badge-suggestion';
                        let cardBg = 'rgba(6, 182, 212, 0.05)';
                        let cardBorder = 'rgba(6, 182, 212, 0.2)';

                        if (finding.severity === 'critical') {
                          severityClass = 'badge-critical';
                          cardBg = 'rgba(239, 68, 68, 0.04)';
                          cardBorder = 'rgba(239, 68, 68, 0.25)';
                        } else if (finding.severity === 'warning') {
                          severityClass = 'badge-warning';
                          cardBg = 'rgba(245, 158, 11, 0.04)';
                          cardBorder = 'rgba(245, 158, 11, 0.25)';
                        } else if (finding.severity === 'praise') {
                          severityClass = 'badge-praise';
                          cardBg = 'rgba(16, 185, 129, 0.04)';
                          cardBorder = 'rgba(16, 185, 129, 0.25)';
                        }

                        return (
                          <tr key={`finding-${fIdx}`} style={{ background: '#080a10' }}>
                            <td colSpan={3} style={{ borderRight: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)' }}></td>
                            <td style={{ padding: '8px 16px' }}>
                              
                              <div style={{
                                background: cardBg,
                                border: `1px solid ${cardBorder}`,
                                borderRadius: '8px',
                                padding: '16px',
                                margin: '6px 0 12px 0',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                              }}>
                                
                                {/* Finding Header */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    {getSeverityIcon(finding.severity)}
                                    <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{finding.title}</span>
                                  </div>
                                  <span className={`severity-badge ${severityClass}`} style={{ fontSize: '0.65rem' }}>
                                    {finding.severity}
                                  </span>
                                </div>

                                {/* Finding Description */}
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: '12px' }}>
                                  {finding.message}
                                </p>

                                {/* Proposed Refactored Code Snippet */}
                                {finding.codeSnippet && (
                                  <div style={{ marginTop: '12px', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '6px', overflow: 'hidden' }}>
                                    <div style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      background: 'rgba(255,255,255,0.02)',
                                      padding: '6px 12px',
                                      fontSize: '0.7rem',
                                      color: 'var(--text-muted)',
                                      borderBottom: '1px solid rgba(255,255,255,0.06)'
                                    }}>
                                      <span>Suggested Fix</span>
                                      <button
                                        onClick={() => handleCopyCode(finding.codeSnippet, findingGlobalIndex)}
                                        style={{
                                          background: 'none',
                                          border: 'none',
                                          color: 'var(--text-muted)',
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          fontSize: '0.7rem'
                                        }}
                                      >
                                        {copiedIndex === findingGlobalIndex ? <Check size={12} style={{ color: 'var(--color-praise)' }} /> : <Copy size={12} />}
                                        {copiedIndex === findingGlobalIndex ? 'Copied' : 'Copy'}
                                      </button>
                                    </div>
                                    <pre className="code-mono" style={{
                                      padding: '10px 14px',
                                      background: '#04060b',
                                      fontSize: '0.75rem',
                                      color: '#a7f3d0',
                                      overflowX: 'auto',
                                      margin: 0
                                    }}>
                                      {finding.codeSnippet}
                                    </pre>
                                  </div>
                                )}

                                {/* Discuss with AI Interaction Section */}
                                <div style={{ marginTop: '14px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                                  {!isDiscussing ? (
                                    <button
                                      onClick={() => setDiscussingIndex(findingGlobalIndex)}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--text-muted)',
                                        fontSize: '0.75rem',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        transition: 'all var(--transition-fast)'
                                      }}
                                      onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
                                      onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                                    >
                                      <MessageSquare size={12} /> Discuss fix with AI
                                    </button>
                                  ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                      {/* Conversation history */}
                                      {messageHistory.length > 0 && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                                          {messageHistory.map((msg, msgIdx) => (
                                            <div key={msgIdx} style={{
                                              padding: '8px 10px',
                                              borderRadius: '6px',
                                              fontSize: '0.75rem',
                                              lineHeight: 1.4,
                                              maxWidth: '90%',
                                              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                              background: msg.role === 'user' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.04)',
                                              border: msg.role === 'user' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid rgba(255,255,255,0.05)',
                                              color: msg.role === 'user' ? '#e0e7ff' : 'var(--text-secondary)'
                                            }}>
                                              <div style={{ fontWeight: 'bold', fontSize: '0.65rem', marginBottom: '2px', opacity: 0.6 }}>
                                                {msg.role === 'user' ? 'You' : 'Reviewer Bot'}
                                              </div>
                                              <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {/* Input Area */}
                                      <div style={{ display: 'flex', gap: '8px' }}>
                                        <input
                                          type="text"
                                          placeholder="Ask follow up (e.g. 'How do I avoid this?')"
                                          value={chatInputs[findingGlobalIndex] || ''}
                                          onChange={(e) => setChatInputs(prev => ({ ...prev, [findingGlobalIndex]: e.target.value }))}
                                          onKeyDown={(e) => e.key === 'Enter' && handleSendChat(findingGlobalIndex, finding)}
                                          className="glass-input"
                                          style={{ flex: 1, fontSize: '0.75rem', padding: '6px 10px' }}
                                          disabled={isChatLoading}
                                        />
                                        <button
                                          onClick={() => handleSendChat(findingGlobalIndex, finding)}
                                          disabled={isChatLoading || !chatInputs[findingGlobalIndex]}
                                          className="btn-primary"
                                          style={{
                                            padding: '0 12px',
                                            borderRadius: '6px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            boxShadow: 'none'
                                          }}
                                        >
                                          {isChatLoading ? (
                                            <div className="spinner" style={{ width: '12px', height: '12px', border: '1.5px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                                          ) : (
                                            <Send size={12} />
                                          )}
                                        </button>
                                        <button
                                          onClick={() => setDiscussingIndex(null)}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--text-muted)',
                                            fontSize: '0.7rem',
                                            cursor: 'pointer',
                                            padding: '0 4px'
                                          }}
                                        >
                                          Close
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>

                              </div>

                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      
    </div>
  );
}
