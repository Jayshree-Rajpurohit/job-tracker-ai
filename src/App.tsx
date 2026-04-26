import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Briefcase, Plus, Trash2, Edit3, X, Check, Sparkles, FileText, TrendingUp, Search, Filter } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────
type Status = 'Applied' | 'Interview' | 'Offer' | 'Rejected' | 'Saved';

interface Job {
  id: string;
  company: string;
  role: string;
  status: Status;
  date: string;
  location: string;
  notes: string;
  salary?: string;
  link?: string;
}

// ── Constants ─────────────────────────────────────────────────
const STATUS_COLORS: Record<Status, string> = {
  Applied:   '#6366f1',
  Interview: '#f59e0b',
  Offer:     '#10b981',
  Rejected:  '#ef4444',
  Saved:     '#8b5cf6',
};

const STATUS_BG: Record<Status, string> = {
  Applied:   'bg-indigo-100 text-indigo-700',
  Interview: 'bg-amber-100 text-amber-700',
  Offer:     'bg-emerald-100 text-emerald-700',
  Rejected:  'bg-red-100 text-red-700',
  Saved:     'bg-purple-100 text-purple-700',
};

const STATUSES: Status[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

const SAMPLE_JOBS: Job[] = [
  { id: '1', company: 'SAP', role: 'Junior Data Engineer', status: 'Applied', date: '2026-04-20', location: 'Walldorf, Germany', notes: 'Applied via careers portal', salary: '€55k', link: '' },
  { id: '2', company: 'Bosch', role: 'Frontend Developer', status: 'Interview', date: '2026-04-18', location: 'Stuttgart, Germany', notes: 'Interview scheduled for next week', salary: '€52k', link: '' },
  { id: '3', company: 'Siemens', role: 'AI Engineer', status: 'Saved', date: '2026-04-22', location: 'Munich, Germany', notes: 'Great match for my skills', salary: '€60k', link: '' },
];

// ── AI Helper ─────────────────────────────────────────────────
async function callClaude(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch('https://models.inference.ai.azure.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 800,
    }),
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content || 'Could not generate response.';
}

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [jobs, setJobs]             = useState<Job[]>(() => {
    const saved = localStorage.getItem('jobtrack-jobs');
    return saved ? JSON.parse(saved) : SAMPLE_JOBS;
  });
  const [view, setView]             = useState<'dashboard' | 'jobs' | 'ai'>('dashboard');
  const [showForm, setShowForm]     = useState(false);
  const [editJob, setEditJob]       = useState<Job | null>(null);
  const [search, setSearch]         = useState('');
  const [filterStatus, setFilter]   = useState<Status | 'All'>('All');
  const [apiKey, setApiKey]         = useState('');
  const [jdText, setJdText]         = useState('');
  const [aiResult, setAiResult]     = useState('');
  const [aiMode, setAiMode]         = useState<'keywords' | 'cover'>('keywords');
  const [aiLoading, setAiLoading]   = useState(false);
  const [form, setForm]             = useState<Partial<Job>>({});

  // Save to localStorage
  useEffect(() => { localStorage.setItem('jobtrack-jobs', JSON.stringify(jobs)); }, [jobs]);

  // ── Derived stats ─────────────────────────────────────────
  const stats = STATUSES.map(s => ({ name: s, count: jobs.filter(j => j.status === s).length }));
  const filtered = jobs.filter(j => {
    const matchSearch = j.company.toLowerCase().includes(search.toLowerCase()) || j.role.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filterStatus === 'All' || j.status === filterStatus;
    return matchSearch && matchFilter;
  });

  // ── Handlers ──────────────────────────────────────────────
  const saveJob = () => {
    if (!form.company || !form.role) return;
    if (editJob) {
      setJobs(jobs.map(j => j.id === editJob.id ? { ...editJob, ...form } as Job : j));
      setEditJob(null);
    } else {
      setJobs([...jobs, { id: Date.now().toString(), status: 'Saved', date: new Date().toISOString().split('T')[0], notes: '', ...form } as Job]);
    }
    setForm({});
    setShowForm(false);
  };

  const deleteJob = (id: string) => setJobs(jobs.filter(j => j.id !== id));

  const openEdit = (job: Job) => { setEditJob(job); setForm(job); setShowForm(true); };

  const runAI = async () => {
    if (!apiKey || !jdText) return;
    setAiLoading(true);
    setAiResult('');
    try {
      const prompt = aiMode === 'keywords'
        ? `Analyze this job description and extract the top 10 most important ATS keywords I should add to my resume. Format as a numbered list with a brief explanation for each.\n\nJob Description:\n${jdText}`
        : `Write a professional cover letter for this job description. Make it concise (3 paragraphs), professional, and highlight skills in data analytics, frontend development, React, Python, and HCI research.\n\nJob Description:\n${jdText}`;
      const result = await callClaude(prompt, apiKey);
      setAiResult(result);
    } catch (e) {
      setAiResult('Error: Could not connect. Please check your GitHub token.');
    }
    setAiLoading(false);
  };

  // ── Styles ────────────────────────────────────────────────
  const styles = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'DM Sans', sans-serif; background: #0f0f13; color: #e2e8f0; min-height: 100vh; }
    h1, h2, h3, .display { font-family: 'Syne', sans-serif; }
    .app { display: flex; min-height: 100vh; }
    .sidebar { width: 240px; background: #16161d; border-right: 1px solid #2a2a35; padding: 24px 16px; display: flex; flex-direction: column; gap: 8px; position: fixed; height: 100vh; }
    .logo { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 800; color: #fff; padding: 8px 12px 24px; letter-spacing: -0.5px; }
    .logo span { color: #6366f1; }
    .nav-btn { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 10px; border: none; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500; background: transparent; color: #94a3b8; transition: all .2s; width: 100%; text-align: left; }
    .nav-btn:hover { background: #1e1e2a; color: #e2e8f0; }
    .nav-btn.active { background: #1e1e2a; color: #6366f1; }
    .main { margin-left: 240px; padding: 32px; flex: 1; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
    .page-title { font-size: 28px; font-weight: 800; color: #fff; }
    .btn { padding: 10px 20px; border-radius: 10px; border: none; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500; transition: all .2s; display: inline-flex; align-items: center; gap: 8px; }
    .btn-primary { background: #6366f1; color: #fff; }
    .btn-primary:hover { background: #4f46e5; transform: translateY(-1px); }
    .btn-danger { background: #ef444420; color: #ef4444; }
    .btn-danger:hover { background: #ef444430; }
    .btn-ghost { background: #1e1e2a; color: #94a3b8; }
    .btn-ghost:hover { background: #2a2a35; color: #e2e8f0; }
    .card { background: #16161d; border: 1px solid #2a2a35; border-radius: 16px; padding: 24px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .stat-card { background: #16161d; border: 1px solid #2a2a35; border-radius: 12px; padding: 20px; }
    .stat-num { font-size: 32px; font-weight: 800; font-family: 'Syne', sans-serif; }
    .stat-label { font-size: 13px; color: #64748b; margin-top: 4px; }
    .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
    .job-card { background: #16161d; border: 1px solid #2a2a35; border-radius: 12px; padding: 20px; margin-bottom: 12px; display: flex; align-items: center; gap: 16px; transition: all .2s; }
    .job-card:hover { border-color: #6366f140; transform: translateX(4px); }
    .company-logo { width: 44px; height: 44px; border-radius: 10px; background: linear-gradient(135deg, #6366f1, #8b5cf6); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 16px; color: #fff; flex-shrink: 0; font-family: 'Syne', sans-serif; }
    .job-info { flex: 1; }
    .job-role { font-weight: 600; font-size: 15px; color: #e2e8f0; }
    .job-company { font-size: 13px; color: #64748b; margin-top: 2px; }
    .job-meta { font-size: 12px; color: #475569; margin-top: 4px; }
    .status-badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .job-actions { display: flex; gap: 8px; }
    .icon-btn { width: 32px; height: 32px; border-radius: 8px; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all .2s; }
    .icon-btn-edit { background: #1e1e2a; color: #94a3b8; }
    .icon-btn-edit:hover { background: #6366f120; color: #6366f1; }
    .icon-btn-del { background: #1e1e2a; color: #94a3b8; }
    .icon-btn-del:hover { background: #ef444420; color: #ef4444; }
    .modal-overlay { position: fixed; inset: 0; background: #00000080; display: flex; align-items: center; justify-content: center; z-index: 100; }
    .modal { background: #16161d; border: 1px solid #2a2a35; border-radius: 20px; padding: 32px; width: 500px; max-width: 90vw; }
    .modal-title { font-size: 20px; font-weight: 700; color: #fff; margin-bottom: 24px; font-family: 'Syne', sans-serif; }
    .form-group { margin-bottom: 16px; }
    .form-label { font-size: 13px; color: #94a3b8; margin-bottom: 6px; display: block; font-weight: 500; }
    .form-input { width: 100%; padding: 10px 14px; background: #0f0f13; border: 1px solid #2a2a35; border-radius: 10px; color: #e2e8f0; font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; transition: border .2s; }
    .form-input:focus { border-color: #6366f1; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 24px; }
    .search-bar { display: flex; gap: 12px; margin-bottom: 24px; }
    .search-input { flex: 1; padding: 10px 16px; background: #16161d; border: 1px solid #2a2a35; border-radius: 10px; color: #e2e8f0; font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; }
    .search-input:focus { border-color: #6366f1; }
    .filter-btns { display: flex; gap: 8px; flex-wrap: wrap; }
    .filter-btn { padding: 6px 14px; border-radius: 20px; border: 1px solid #2a2a35; background: transparent; color: #64748b; font-size: 13px; cursor: pointer; transition: all .2s; }
    .filter-btn.active { background: #6366f1; color: #fff; border-color: #6366f1; }
    .ai-box { background: #0f0f13; border: 1px solid #2a2a35; border-radius: 12px; padding: 20px; margin-top: 20px; }
    .ai-result { white-space: pre-wrap; font-size: 14px; line-height: 1.7; color: #cbd5e1; }
    .tab-bar { display: flex; gap: 4px; background: #0f0f13; border-radius: 10px; padding: 4px; margin-bottom: 20px; width: fit-content; }
    .tab { padding: 8px 16px; border-radius: 8px; border: none; cursor: pointer; font-size: 13px; font-weight: 500; transition: all .2s; background: transparent; color: #64748b; }
    .tab.active { background: #6366f1; color: #fff; }
    .empty { text-align: center; padding: 60px 20px; color: #475569; }
    .empty-icon { font-size: 48px; margin-bottom: 12px; }
    textarea.form-input { resize: vertical; min-height: 120px; }
    @media (max-width: 768px) { .sidebar { display: none; } .main { margin-left: 0; padding: 16px; } .charts-grid { grid-template-columns: 1fr; } }
  `;

  return (
    <>
      <style>{styles}</style>
      <div className="app">

        {/* Sidebar */}
        <aside className="sidebar">
          <div className="logo">Job<span>Track</span> AI</div>
          {[
            { id: 'dashboard', label: 'Dashboard', icon: <TrendingUp size={16} /> },
            { id: 'jobs',      label: 'Applications', icon: <Briefcase size={16} /> },
            { id: 'ai',        label: 'AI Assistant', icon: <Sparkles size={16} /> },
          ].map(({ id, label, icon }) => (
            <button key={id} className={`nav-btn ${view === id ? 'active' : ''}`} onClick={() => setView(id as any)}>
              {icon} {label}
            </button>
          ))}
          <div style={{ marginTop: 'auto', padding: '16px 12px 0', borderTop: '1px solid #2a2a35' }}>
            <div style={{ fontSize: 12, color: '#475569', marginBottom: 8 }}>GitHub Token</div>
            <input className="form-input" type="password" placeholder="ghp_..." value={apiKey} onChange={e => setApiKey(e.target.value)} style={{ fontSize: 12, padding: '8px 10px' }} />
          </div>
        </aside>

        {/* Main content */}
        <main className="main">

          {/* ── DASHBOARD ── */}
          {view === 'dashboard' && (
            <>
              <div className="header">
                <h1 className="page-title">Dashboard</h1>
                <button className="btn btn-primary" onClick={() => { setEditJob(null); setForm({}); setShowForm(true); }}>
                  <Plus size={16} /> Add Job
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-num" style={{ color: '#6366f1' }}>{jobs.length}</div>
                  <div className="stat-label">Total Applications</div>
                </div>
                <div className="stat-card">
                  <div className="stat-num" style={{ color: '#f59e0b' }}>{jobs.filter(j => j.status === 'Interview').length}</div>
                  <div className="stat-label">Interviews</div>
                </div>
                <div className="stat-card">
                  <div className="stat-num" style={{ color: '#10b981' }}>{jobs.filter(j => j.status === 'Offer').length}</div>
                  <div className="stat-label">Offers</div>
                </div>
                <div className="stat-card">
                  <div className="stat-num" style={{ color: '#ef4444' }}>{jobs.filter(j => j.status === 'Rejected').length}</div>
                  <div className="stat-label">Rejected</div>
                </div>
                <div className="stat-card">
                  <div className="stat-num" style={{ color: '#8b5cf6' }}>{jobs.filter(j => j.status === 'Applied').length}</div>
                  <div className="stat-label">Applied</div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="card">
                  <h3 style={{ marginBottom: 20, fontSize: 15, color: '#94a3b8' }}>Applications by Status</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={stats}>
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#16161d', border: '1px solid #2a2a35', borderRadius: 8, color: '#e2e8f0' }} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {stats.map((s) => <Cell key={s.name} fill={STATUS_COLORS[s.name as Status]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card">
                  <h3 style={{ marginBottom: 20, fontSize: 15, color: '#94a3b8' }}>Status Breakdown</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={stats.filter(s => s.count > 0)} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, count }) => `${name}: ${count}`}>
                        {stats.map((s) => <Cell key={s.name} fill={STATUS_COLORS[s.name as Status]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#16161d', border: '1px solid #2a2a35', borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 16, fontSize: 15, color: '#94a3b8' }}>Recent Applications</h3>
                {jobs.slice(-3).reverse().map(job => (
                  <div key={job.id} className="job-card">
                    <div className="company-logo">{job.company[0]}</div>
                    <div className="job-info">
                      <div className="job-role">{job.role}</div>
                      <div className="job-company">{job.company} · {job.location}</div>
                    </div>
                    <span className={`status-badge ${STATUS_BG[job.status]}`}>{job.status}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ── JOBS ── */}
          {view === 'jobs' && (
            <>
              <div className="header">
                <h1 className="page-title">Applications</h1>
                <button className="btn btn-primary" onClick={() => { setEditJob(null); setForm({}); setShowForm(true); }}>
                  <Plus size={16} /> Add Job
                </button>
              </div>

              <div className="search-bar">
                <input className="search-input" placeholder="🔍 Search company or role..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>

              <div className="filter-btns" style={{ marginBottom: 20 }}>
                {(['All', ...STATUSES] as const).map(s => (
                  <button key={s} className={`filter-btn ${filterStatus === s ? 'active' : ''}`} onClick={() => setFilter(s)}>{s}</button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">📋</div>
                  <div>No applications found</div>
                </div>
              ) : filtered.map(job => (
                <div key={job.id} className="job-card">
                  <div className="company-logo">{job.company[0]}</div>
                  <div className="job-info">
                    <div className="job-role">{job.role}</div>
                    <div className="job-company">{job.company} · {job.location}</div>
                    <div className="job-meta">{job.date} {job.salary && `· ${job.salary}`}</div>
                    {job.notes && <div className="job-meta" style={{ marginTop: 4, color: '#475569' }}>{job.notes}</div>}
                  </div>
                  <span className={`status-badge ${STATUS_BG[job.status]}`}>{job.status}</span>
                  <div className="job-actions">
                    <button className="icon-btn icon-btn-edit" onClick={() => openEdit(job)}><Edit3 size={14} /></button>
                    <button className="icon-btn icon-btn-del" onClick={() => deleteJob(job.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* ── AI ASSISTANT ── */}
          {view === 'ai' && (
            <>
              <div className="header">
                <h1 className="page-title">AI Assistant</h1>
              </div>

              <div className="card">
                <div className="tab-bar">
                  <button className={`tab ${aiMode === 'keywords' ? 'active' : ''}`} onClick={() => setAiMode('keywords')}>
                    🔍 Keyword Extractor
                  </button>
                  <button className={`tab ${aiMode === 'cover' ? 'active' : ''}`} onClick={() => setAiMode('cover')}>
                    📝 Cover Letter
                  </button>
                </div>

                <p style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>
                  {aiMode === 'keywords'
                    ? 'Paste a job description to extract the top ATS keywords for your resume'
                    : 'Paste a job description to auto-generate a professional cover letter'}
                </p>

                <textarea
                  className="form-input"
                  style={{ minHeight: 180, marginBottom: 16 }}
                  placeholder="Paste job description here..."
                  value={jdText}
                  onChange={e => setJdText(e.target.value)}
                />

                <button className="btn btn-primary" onClick={runAI} disabled={aiLoading || !apiKey || !jdText}>
                  <Sparkles size={16} />
                  {aiLoading ? 'Generating...' : aiMode === 'keywords' ? 'Extract Keywords' : 'Generate Cover Letter'}
                </button>

                {!apiKey && (
                  <p style={{ fontSize: 12, color: '#f59e0b', marginTop: 8 }}>⚠️ Enter your GitHub token in the sidebar first!</p>
                )}

                {aiResult && (
                  <div className="ai-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: 13, color: '#6366f1', fontWeight: 600 }}>✨ AI Result</span>
                      <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => navigator.clipboard.writeText(aiResult)}>
                        Copy
                      </button>
                    </div>
                    <div className="ai-result">{aiResult}</div>
                  </div>
                )}
              </div>
            </>
          )}

        </main>

        {/* ── ADD/EDIT MODAL ── */}
        {showForm && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
            <div className="modal">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h2 className="modal-title" style={{ margin: 0 }}>{editJob ? 'Edit Job' : 'Add New Job'}</h2>
                <button className="icon-btn icon-btn-edit" onClick={() => setShowForm(false)}><X size={16} /></button>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company *</label>
                  <input className="form-input" placeholder="e.g. SAP" value={form.company || ''} onChange={e => setForm({ ...form, company: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <input className="form-input" placeholder="e.g. Data Engineer" value={form.role || ''} onChange={e => setForm({ ...form, role: e.target.value })} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'Saved'} onChange={e => setForm({ ...form, status: e.target.value as Status })}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date Applied</label>
                  <input className="form-input" type="date" value={form.date || ''} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input className="form-input" placeholder="e.g. Berlin, Germany" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary</label>
                  <input className="form-input" placeholder="e.g. €55,000" value={form.salary || ''} onChange={e => setForm({ ...form, salary: e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Job Link</label>
                <input className="form-input" placeholder="https://..." value={form.link || ''} onChange={e => setForm({ ...form, link: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" placeholder="Any notes about this application..." value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>

              <div className="form-actions">
                <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveJob}><Check size={16} /> Save</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
