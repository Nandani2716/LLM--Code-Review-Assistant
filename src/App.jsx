import { useState, useEffect } from 'react';
import { GitPullRequest, ShieldCheck, HeartHandshake, HelpCircle } from 'lucide-react';
import PRInput from './components/PRInput';
import Dashboard from './components/Dashboard';

function App() {
  const [activeView, setActiveView] = useState('input'); // 'input' | 'dashboard'
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [analysisData, setAnalysisData] = useState(null);
  const [apiKey, setApiKey] = useState(null);
  const [standards, setStandards] = useState([]);

  const fetchStandards = async () => {
    try {
      const response = await fetch('/api/standards');
      const data = await response.json();
      if (data.success) {
        setStandards(data.standards);
      }
    } catch (err) {
      console.error("Failed to fetch standards:", err);
    }
  };

  useEffect(() => {
    fetchStandards();
  }, []);

  const handleSaveStandard = async (filename, content) => {
    try {
      const response = await fetch('/api/standards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filename, content }),
      });
      const data = await response.json();
      if (data.success) {
        await fetchStandards(); // reload active standards
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleStartAnalysis = async (payload) => {
    setIsLoading(true);
    setErrorMsg('');
    setApiKey(payload.apiKey);

    try {
      const response = await fetch('/api/analyze-pr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'An error occurred while analyzing the PR code.');
      }

      setAnalysisData(data);
      setActiveView('dashboard');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Connection error. Make sure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      
      {/* Top Navbar */}
      <header className="glass-panel navbar">
        <div className="nav-logo">
          <GitPullRequest size={22} style={{ color: '#818cf8' }} />
          <span>Antigravity <span style={{ fontWeight: 400, opacity: 0.8 }}>PR Reviewer</span></span>
        </div>
        
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={14} style={{ color: 'var(--color-praise)' }} /> Safe Merges
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HeartHandshake size={14} style={{ color: 'var(--color-suggestion)' }} /> Automated Review
          </span>
        </div>
      </header>

      {/* Main View Router */}
      <main style={{ flex: 1 }}>
        {errorMsg && activeView === 'input' && (
          <div style={{
            maxWidth: '750px',
            margin: '20px auto 0 auto',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            color: 'var(--color-critical)',
            padding: '16px',
            borderRadius: '8px',
            fontSize: '0.85rem'
          }}>
            <strong>Analysis Failed:</strong> {errorMsg}
          </div>
        )}

        {activeView === 'input' ? (
          <PRInput 
            onStartAnalysis={handleStartAnalysis} 
            isLoading={isLoading} 
            standards={standards}
            onSaveStandard={handleSaveStandard}
          />
        ) : (
          <Dashboard 
            analysisData={analysisData} 
            onBack={() => setActiveView('input')} 
            apiKey={apiKey}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        marginTop: '60px',
        padding: '24px 0',
        textAlign: 'center',
        borderTop: '1px solid var(--border-color)',
        fontSize: '0.75rem',
        color: 'var(--text-muted)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span>&copy; {new Date().getFullYear()} Antigravity Code Assistance. All rights reserved.</span>
        <div style={{ display: 'flex', gap: '12px' }}>
          <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
          <span>&middot;</span>
          <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</a>
          <span>&middot;</span>
          <a href="#" style={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <HelpCircle size={12} /> Documentation
          </a>
        </div>
      </footer>

    </div>
  );
}

export default App;

