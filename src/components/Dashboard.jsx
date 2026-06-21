import React, { useState } from 'react';
import { 
  FileText, ShieldAlert, AlertTriangle, Lightbulb, Heart, ArrowLeft, 
  MessageSquare, ChevronRight, Settings, AlertCircle, Info, Sparkles 
} from 'lucide-react';
import DiffViewer from './DiffViewer';
import ChatAssistant from './ChatAssistant';

export default function Dashboard({ analysisData, onBack, apiKey }) {
  const { files, findings, summary, mode } = analysisData;
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [showChat, setShowChat] = useState(true);

  const activeFile = files[selectedFileIndex];
  
  // Filter findings for the currently selected file
  const activeFileFindings = findings.filter(f => f.file === activeFile.to);

  // Helper to count findings by severity for a specific file
  const getFileFindingCounts = (fileName) => {
    const fileFindings = findings.filter(f => f.file === fileName);
    let critical = 0;
    let warning = 0;
    let suggestion = 0;
    let praise = 0;

    fileFindings.forEach(f => {
      if (f.severity === 'critical') critical++;
      else if (f.severity === 'warning') warning++;
      else if (f.severity === 'suggestion') suggestion++;
      else if (f.severity === 'praise') praise++;
    });

    return { critical, warning, suggestion, praise };
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--color-praise)';
    if (score >= 50) return 'var(--color-warning)';
    return 'var(--color-critical)';
  };

  return (
    <div className="slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '85vh' }}>
      
      {/* Top Controls Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={onBack}
          className="btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={16} /> Review Another PR
        </button>

        {/* Mode Warning Banner */}
        {mode === 'mock' ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            color: 'var(--color-warning)',
            padding: '6px 14px',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600
          }}>
            <Info size={14} /> Running in Local Mock Review Mode
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            color: 'var(--color-praise)',
            padding: '6px 14px',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600
          }}>
            <Sparkles size={14} /> Gemini Live AI Audit Active
          </div>
        )}
      </div>

      {/* Summary Scoreboard Panel */}
      <div className="glass-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px', padding: '20px' }}>
        
        {/* Quality Score */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border-color)', paddingRight: '10px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '8px' }}>
            PR Quality Score
          </span>
          <div style={{ 
            fontSize: '2.2rem', 
            fontWeight: 800, 
            color: getScoreColor(summary.score),
            textShadow: `0 0 15px ${getScoreColor(summary.score)}30`
          }}>
            {summary.score}<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/100</span>
          </div>
        </div>

        {/* Reviewed Files */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '8px' }}>
            Reviewed Files
          </span>
          <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>
            {summary.totalFiles}
          </div>
        </div>

        {/* Critical Count */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldAlert size={12} style={{ color: 'var(--color-critical)' }} /> Critical
          </span>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: summary.critical > 0 ? 'var(--color-critical)' : 'inherit' }}>
            {summary.critical}
          </div>
        </div>

        {/* Warnings */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertTriangle size={12} style={{ color: 'var(--color-warning)' }} /> Warnings
          </span>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: summary.warning > 0 ? 'var(--color-warning)' : 'inherit' }}>
            {summary.warning}
          </div>
        </div>

        {/* Suggestions */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Lightbulb size={12} style={{ color: 'var(--color-suggestion)' }} /> Suggestions
          </span>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: summary.suggestion > 0 ? 'var(--color-suggestion)' : 'inherit' }}>
            {summary.suggestion}
          </div>
        </div>

        {/* Praises */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Heart size={12} style={{ color: 'var(--color-praise)' }} /> Praise
          </span>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: summary.praise > 0 ? 'var(--color-praise)' : 'inherit' }}>
            {summary.praise}
          </div>
        </div>

      </div>

      {/* Main Content Workspace Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `260px 1fr ${showChat ? '340px' : '0px'}`,
        gap: '20px',
        transition: 'grid-template-columns var(--transition-normal)'
      }}>
        
        {/* Left Side: File Explorer Panel */}
        <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', height: 'fit-content' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.5px' }}>
            MODIFIED FILES
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {files.map((file, idx) => {
              const isActive = idx === selectedFileIndex;
              const counts = getFileFindingCounts(file.to);
              
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedFileIndex(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: isActive ? 'var(--accent-color)' : 'transparent',
                    background: isActive ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255,255,255,0.02)',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <FileText size={14} style={{ flexShrink: 0, color: isActive ? 'var(--accent-color)' : 'var(--text-muted)' }} />
                    <span style={{ fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {file.to.split('/').pop()}
                    </span>
                  </div>

                  {/* Finding indicator dots on file item */}
                  <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                    {counts.critical > 0 && (
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-critical)' }} title={`${counts.critical} Critical findings`} />
                    )}
                    {counts.warning > 0 && (
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-warning)' }} title={`${counts.warning} Warnings`} />
                    )}
                    {counts.suggestion > 0 && (
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-suggestion)' }} title={`${counts.suggestion} Suggestions`} />
                    )}
                    {counts.praise > 0 && (
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-praise)' }} title={`${counts.praise} Praises`} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: File Diff Canvas */}
        <div className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {/* Top Panel Actions */}
          <div style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.01)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span>Reviewing file</span>
              <ChevronRight size={14} />
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{activeFile.to}</span>
            </div>
            
            {/* Toggle chat sidebar */}
            <button
              onClick={() => setShowChat(!showChat)}
              className="btn-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                fontSize: '0.75rem',
                borderColor: showChat ? 'var(--accent-color)' : 'var(--border-color)',
                background: showChat ? 'rgba(99, 102, 241, 0.08)' : 'transparent'
              }}
            >
              <MessageSquare size={14} />
              <span>{showChat ? 'Hide Copilot Chat' : 'Open Copilot Chat'}</span>
            </button>
          </div>

          <DiffViewer 
            file={activeFile} 
            findings={activeFileFindings} 
            apiKey={apiKey}
          />
        </div>

        {/* Right Side: Collapsible Copilot Chat Panel */}
        {showChat && (
          <div style={{ minWidth: '320px' }}>
            <ChatAssistant 
              summary={summary} 
              findings={findings} 
              apiKey={apiKey}
            />
          </div>
        )}

      </div>
      
    </div>
  );
}
