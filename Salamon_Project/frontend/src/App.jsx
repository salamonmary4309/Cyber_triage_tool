import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Activity, AlertTriangle, BarChart3, BriefcaseBusiness, ChevronDown, Clock3,
  Download, FileSearch, FolderKanban, LayoutDashboard, LogOut, Menu, Plus,
  Search, ShieldCheck, UploadCloud, UserRound, X
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './index.css'

const API = 'http://127.0.0.1:8000/api'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cases', label: 'Cases', icon: FolderKanban },
  { id: 'evidence', label: 'Evidence', icon: FileSearch },
  { id: 'analysis', label: 'Analysis', icon: BarChart3 },
  { id: 'timeline', label: 'Timeline', icon: Clock3 },
  { id: 'reports', label: 'Reports', icon: BriefcaseBusiness },
]

const chartData = [
  { day: 'Mon', findings: 12 }, { day: 'Tue', findings: 18 }, { day: 'Wed', findings: 15 },
  { day: 'Thu', findings: 26 }, { day: 'Fri', findings: 21 }, { day: 'Sat', findings: 34 },
  { day: 'Sun', findings: 29 },
]

function App() {
  const [page, setPage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [cases, setCases] = useState([])
  const [findings, setFindings] = useState([])
  const [stats, setStats] = useState({ openCases: 0, evidenceFiles: 0, highRiskFindings: 0, iocsDetected: 0 })
  const [selectedCase, setSelectedCase] = useState(null)
  const [modal, setModal] = useState(false)
  const [caseForm, setCaseForm] = useState({ title: '', description: '', severity: 'Medium' })

  async function loadData() {
    try {
      const { data } = await axios.get(`${API}/dashboard`)
      setCases(data.cases)
      setFindings(data.findings)
      setStats(data.stats)
      setSelectedCase(data.cases[0] || null)
    } catch (_) {
      setCases([{ id: 1, title: 'Endpoint Compromise — WKSTN-042', status: 'In Progress', severity: 'Critical', investigator: 'Alex Morgan', created_at: new Date().toISOString() }])
      setFindings([
        { id: 1, title: 'Suspicious PowerShell Execution', severity: 'Critical', indicator: 'powershell.exe -enc', confidence: 96 },
        { id: 2, title: 'Unusual Failed Login Pattern', severity: 'High', indicator: '192.168.1.42', confidence: 88 },
        { id: 3, title: 'Outbound Beaconing Detected', severity: 'High', indicator: '185.220.101.24', confidence: 81 },
      ])
      setStats({ openCases: 12, evidenceFiles: 48, highRiskFindings: 7, iocsDetected: 23 })
      setSelectedCase({ id: 1, title: 'Endpoint Compromise — WKSTN-042', status: 'In Progress', severity: 'Critical', investigator: 'Alex Morgan' })
    }
  }

  useEffect(() => { loadData() }, [])

  async function createCase(e) {
    e.preventDefault()
    await axios.post(`${API}/cases`, caseForm)
    setModal(false)
    setCaseForm({ title: '', description: '', severity: 'Medium' })
    loadData()
  }

  async function downloadReport() {
    if (!selectedCase) return
    const response = await axios.get(`${API}/cases/${selectedCase.id}/report`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = `case-${selectedCase.id}-report.txt`
    link.click()
    window.URL.revokeObjectURL(url)
  }

  function StatCard({ title, value, change, tone, icon: Icon }) {
    return (
      <div className="stat-card">
        <div className="stat-top">
          <div><p>{title}</p><h3>{value}</h3></div>
          <div className={`stat-icon ${tone}`}><Icon size={20} /></div>
        </div>
        <span className={tone === 'red' ? 'change negative' : 'change'}><Activity size={12} /> {change}</span>
      </div>
    )
  }

  function PageHeader({ title, subtitle, action }) {
    return (
      <header className="page-header">
        <div><h1>{title}</h1><p>{subtitle}</p></div>
        {action}
      </header>
    )
  }

  function Severity({ value }) {
    return <span className={`severity ${value?.toLower?.()}`}>{value}</span>
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="overlay" onClick={() => setSidebarOpen(false)} />}
      <aside className={sidebarOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand"><div className="brand-mark"><ShieldCheck size={21} /></div><div><strong>CYBER</strong><span>TRIAGE</span></div></div>
        <button className="sidebar-close" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        <nav>
          <p className="nav-label">WORKSPACE</p>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(id); setSidebarOpen(false) }}>
              <Icon size={18} /><span>{label}</span>{id === 'cases' && <b>12</b>}
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">AM</div><div><strong>Alex Morgan</strong><span>Senior Investigator</span></div><ChevronDown size={16} />
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <button className="menu-button" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="search"><Search size={17} /><input placeholder="Search cases, evidence, IOCs..." /><kbd>⌘ K</kbd></div>
          <button className="notification"><AlertTriangle size={18} /><i /></button>
          <button className="logout"><LogOut size={17} /><span>Sign out</span></button>
        </div>

        <div className="content">
          {page === 'dashboard' && <>
            <PageHeader title="Investigation Dashboard" subtitle="Monitor active cases and recent forensic findings" action={<button className="primary-button" onClick={() => setModal(true)}><Plus size={17} /> New Case</button>} />
            <section className="stats-grid">
              <StatCard title="Open Cases" value={stats.openCases || 12} change="2 new this week" tone="blue" icon={FolderKanban} />
              <StatCard title="Evidence Files" value={stats.evidenceFiles || 48} change="8 uploaded today" tone="purple" icon={FileSearch} />
              <StatCard title="High Risk Findings" value={stats.highRiskFindings || 7} change="3 require review" tone="red" icon={AlertTriangle} />
              <StatCard title="IOCs Detected" value={stats.iocsDetected || 23} change="12 validated" tone="green" icon={Activity} />
            </section>

            <section className="dashboard-grid">
              <div className="panel chart-panel">
                <div className="panel-head"><div><h2>Findings Activity</h2><p>Detection volume over the last 7 days</p></div><button className="select-button">Last 7 days <ChevronDown size={14} /></button></div>
                <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ left: -20, right: 8, top: 10, bottom: 0 }}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f46e5" stopOpacity={0.25}/><stop offset="100%" stopColor="#4f46e5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf0f5" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill:'#8b93a7', fontSize:12 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill:'#8b93a7', fontSize:12 }}/><Tooltip/><Area type="monotone" dataKey="findings" stroke="#4f46e5" strokeWidth={2.5} fill="url(#fill)" /></AreaChart></ResponsiveContainer></div>
              </div>
              <div className="panel cases-panel">
                <div className="panel-head"><div><h2>Active Cases</h2><p>Recently updated investigations</p></div><button className="text-button" onClick={() => setPage('cases')}>View all</button></div>
                <div className="case-list">
                  {(cases.length ? cases : [{id:1,title:'Endpoint Compromise — WKSTN-042',status:'In Progress',severity:'Critical'}]).slice(0,4).map((c, i) => <button key={c.id} className="case-row" onClick={() => {setSelectedCase(c); setPage('evidence')}}><div className={`case-type case-${i % 3}`}><BriefcaseBusiness size={17}/></div><div><strong>{c.title}</strong><span>CASE-{String(c.id).padStart(4,'0')} · {c.status}</span></div><Severity value={c.severity}/></button>)}
                </div>
              </div>
            </section>

            <section className="panel findings-panel">
              <div className="panel-head"><div><h2>Recent Findings</h2><p>Latest indicators requiring analyst review</p></div><button className="text-button" onClick={() => setPage('analysis')}>View analysis</button></div>
              <div className="table-wrap"><table><thead><tr><th>Finding</th><th>Severity</th><th>Indicator</th><th>Confidence</th><th>Status</th></tr></thead><tbody>{(findings.length ? findings : []).slice(0,5).map((f, i) => <tr key={f.id}><td><div className="finding-name"><div className={`finding-dot dot-${i % 3}`}><AlertTriangle size={15}/></div><strong>{f.title}</strong></div></td><td><Severity value={f.severity}/></td><td><code>{f.indicator || '—'}</code></td><td><div className="confidence"><div><span style={{width:`${f.confidence || 80}%`}}/></div><b>{f.confidence || 80}%</b></div></td><td><span className="review-state">Needs review</span></td></tr>)}</tbody></table></div>
            </section>
          </>}

          {page === 'cases' && <>
            <PageHeader title="Cases" subtitle="Manage and track investigation cases" action={<button className="primary-button" onClick={() => setModal(true)}><Plus size={17}/> New Case</button>} />
            <section className="panel"><div className="table-wrap"><table><thead><tr><th>Case</th><th>Investigator</th><th>Status</th><th>Severity</th><th>Created</th></tr></thead><tbody>{cases.map(c => <tr key={c.id} onClick={() => {setSelectedCase(c); setPage('evidence')}}><td><strong>{c.title}</strong><small>CASE-{String(c.id).padStart(4,'0')}</small></td><td><div className="investigator"><div className="mini-avatar">AM</div>{c.investigator || 'Alex Morgan'}</div></td><td><span className="review-state">{c.status}</span></td><td><Severity value={c.severity}/></td><td>{new Date(c.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div></section>
          </>}

          {(page === 'evidence' || page === 'analysis' || page === 'timeline' || page === 'reports') && <>
            <PageHeader title={page.charAt(0).toUpperCase()+page.slice(1)} subtitle={selectedCase ? `Working in ${selectedCase.title}` : 'Select a case to begin'} action={page === 'reports' ? <button className="primary-button" onClick={downloadReport}><Download size={17}/> Export Report</button> : null} />
            {page === 'evidence' && <EvidencePage selectedCase={selectedCase} />}
            {page === 'analysis' && <AnalysisPage findings={findings} />}
            {page === 'timeline' && <TimelinePage />}
            {page === 'reports' && <ReportsPage selectedCase={selectedCase} findings={findings} />}
          </>}
        </div>
      </main>

      {modal && <div className="modal-backdrop" onClick={() => setModal(false)}><form className="modal" onSubmit={createCase} onClick={e => e.stopPropagation()}><div className="modal-head"><div><h2>Create new case</h2><p>Start a new forensic investigation</p></div><button type="button" onClick={() => setModal(false)}><X size={18}/></button></div><label>Case title<input required value={caseForm.title} onChange={e => setCaseForm({...caseForm,title:e.target.value})} placeholder="e.g. Suspicious endpoint activity"/></label><label>Description<textarea value={caseForm.description} onChange={e => setCaseForm({...caseForm,description:e.target.value})} placeholder="Brief incident summary"/></label><label>Severity<select value={caseForm.severity} onChange={e => setCaseForm({...caseForm,severity:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(false)}>Cancel</button><button className="primary-button">Create Case</button></div></form></div>}
    </div>
  )
}

function EvidencePage({ selectedCase }) {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  async function upload(e) {
    if (!selectedCase || !e.target.files?.length) return
    setUploading(true)
    const form = new FormData(); Array.from(e.target.files).forEach(f => form.append('files', f))
    await axios.post(`${API}/cases/${selectedCase.id}/evidence`, form)
    setFiles(Array.from(e.target.files)); setUploading(false)
  }
  return <section className="panel evidence-panel"><div className="upload-zone" onClick={() => document.querySelector('#evidence-input').click()}><input id="evidence-input" type="file" multiple onChange={upload}/><div className="upload-icon"><UploadCloud size={26}/></div><h2>{uploading ? 'Uploading and hashing…' : 'Drop evidence files here'}</h2><p>or click to browse · CSV, JSON, TXT, LOG, PCAP, ZIP</p><button type="button" className="secondary-button">Choose files</button></div>{files.length > 0 && <div className="uploaded-files">{files.map((f,i)=><div key={i}><FileSearch size={18}/><div><strong>{f.name}</strong><span>{(f.size/1024).toFixed(1)} KB · SHA-256 calculated</span></div><ShieldCheck size={18}/></div>)}</div>}</section>
}

function AnalysisPage({ findings }) {
  return <section className="analysis-grid"><div className="panel findings-panel"><div className="panel-head"><div><h2>Detected Findings</h2><p>Ranked by severity and confidence</p></div></div><div className="finding-cards">{findings.map((f,i)=><div className="finding-card" key={f.id||i}><div className="finding-index">{String(i+1).padStart(2,'0')}</div><div><span className={`finding-severity ${f.severity?.toLowerCase()}`}>{f.severity}</span><h3>{f.title}</h3><code>{f.indicator}</code></div><div className="score-ring"><strong>{f.confidence||80}%</strong><span>confidence</span></div></div>)}</div></div><div className="panel risk-panel"><h2>Risk Summary</h2><div className="risk-score"><strong>87</strong><span>CRITICAL</span></div><p>Overall incident risk</p><div className="risk-breakdown"><div><span>Critical</span><b>3</b></div><div><span>High</span><b>4</b></div><div><span>Medium</span><b>6</b></div></div></div></section>
}

function TimelinePage() {
  const events = [{time:'09:42:18',title:'Malicious process execution detected',detail:'powershell.exe spawned by winword.exe',tone:'red'},{time:'09:43:05',title:'Outbound network connection',detail:'185.220.101.24:443',tone:'orange'},{time:'09:46:32',title:'Authentication failure threshold exceeded',detail:'8 failed attempts on WKSTN-042',tone:'yellow'},{time:'10:02:11',title:'Evidence collection initiated',detail:'Memory and disk artifacts uploaded',tone:'blue'}]
  return <section className="panel timeline-panel">{events.map((e,i)=><div className="timeline-row" key={i}><div className="timeline-time">{e.time}</div><div className={`timeline-node ${e.tone}`}><span/></div><div><h3>{e.title}</h3><p>{e.detail}</p></div></div>)}</section>
}

function ReportsPage({ selectedCase, findings }) {
  return <section className="reports-grid"><div className="panel report-preview"><div className="report-toolbar"><strong>Investigation Report</strong><span>{selectedCase?.title || 'No case selected'}</span></div><div className="report-body"><div className="report-brand"><ShieldCheck size={22}/><strong>CYBER TRIAGE</strong></div><h1>{selectedCase?.title || 'Investigation Report'}</h1><p>Executive incident analysis and evidence summary</p><hr/><h2>Key Findings</h2>{findings.slice(0,4).map((f,i)=><div className="report-finding" key={i}><b>{i+1}</b><div><strong>{f.title}</strong><span>{f.description || 'Indicator requires continued investigation.'}</span></div></div>)}</div></div><div className="panel report-options"><h2>Report Details</h2><div className="report-meta"><span>Case ID</span><b>CASE-{String(selectedCase?.id||1).padStart(4,'0')}</b></div><div className="report-meta"><span>Classification</span><b>CONFIDENTIAL</b></div><div className="report-meta"><span>Findings</span><b>{findings.length}</b></div><div className="report-meta"><span>Format</span><b>Text document</b></div></div></section>
}

export default App
