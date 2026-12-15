import { useState, useCallback, useRef } from 'react'
import {
  Upload, FileText, Briefcase, ChevronRight, CheckCircle, XCircle,
  Clock, Pause, Download, Eye, Plus, Sparkles, Users, TrendingUp,
  Star, AlertCircle, X, ArrowLeft, RefreshCw, Search, SlidersHorizontal,
  FileSearch, Cpu, AlertTriangle, Info, Mail, Send, Edit3,
  MailCheck, MailX, Building2
} from 'lucide-react'
import {
  analyzeResume, generateJobDescription,
  generateEmailTemplate, sendShortlistEmail,
} from '../../services/atsService'
import type { Candidate, Job, CandidateStatus, EmailTemplate, ATSStep } from '../../types/ats'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function uid() { return Math.random().toString(36).slice(2, 10) }
function scoreColor(n: number) { return n >= 75 ? '#10b981' : n >= 50 ? '#f59e0b' : '#ef4444' }
function scoreTw(n: number) { return n >= 75 ? 'text-emerald-600' : n >= 50 ? 'text-amber-600' : 'text-red-500' }

function statusCfg(status: CandidateStatus) {
  const m: Record<CandidateStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    shortlisted: { label: 'Shortlisted', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: <CheckCircle size={12} /> },
    rejected:    { label: 'Rejected',    cls: 'bg-red-100 text-red-700 border-red-200',             icon: <XCircle size={12} /> },
    on_hold:     { label: 'On Hold',     cls: 'bg-amber-100 text-amber-700 border-amber-200',       icon: <Pause size={12} /> },
    analyzing:   { label: 'Analyzing…',  cls: 'bg-blue-100 text-blue-700 border-blue-200',          icon: <RefreshCw size={12} className="animate-spin" /> },
    pending:     { label: 'Pending',     cls: 'bg-gray-100 text-gray-500 border-gray-200',          icon: <Clock size={12} /> },
    error:       { label: 'Error',       cls: 'bg-red-100 text-red-600 border-red-200',             icon: <AlertTriangle size={12} /> },
  }
  return m[status] ?? m.pending
}

// ─── Score Ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const r = size / 2 - 5
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth="5" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={scoreColor(score)} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`font-bold ${scoreTw(score)}`} style={{ fontSize: size * 0.22 }}>{score}</span>
      </div>
    </div>
  )
}

// ─── Email Status Badge ───────────────────────────────────────────────────────
function EmailBadge({ status }: { status?: string }) {
  if (!status || status === 'not_sent') return null
  const cfg: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
    sending: { cls: 'bg-blue-100 text-blue-700', icon: <Send size={10} className="animate-pulse" />, label: 'Sending…' },
    sent:    { cls: 'bg-emerald-100 text-emerald-700', icon: <MailCheck size={10} />, label: 'Email Sent' },
    failed:  { cls: 'bg-red-100 text-red-600', icon: <MailX size={10} />, label: 'Failed' },
  }
  const c = cfg[status]
  if (!c) return null
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${c.cls}`}>
      {c.icon} {c.label}
    </span>
  )
}

// ─── Candidate Card ───────────────────────────────────────────────────────────
function CandidateCard({
  candidate, rank, selected, onView, onStatusChange, onToggleSelect,
}: {
  candidate: Candidate; rank?: number; selected?: boolean
  onView: (c: Candidate) => void
  onStatusChange: (id: string, s: CandidateStatus) => void
  onToggleSelect?: (id: string) => void
}) {
  const { label, cls, icon } = statusCfg(candidate.status)
  const isDone = !['analyzing', 'pending'].includes(candidate.status)

  return (
    <div className={`bg-white rounded-2xl border p-4 transition-all duration-200 flex flex-col gap-3 hover:shadow-md
      ${selected ? 'border-primary-400 ring-2 ring-primary-200' : candidate.status === 'shortlisted' ? 'border-emerald-200' : candidate.status === 'error' ? 'border-red-200' : 'border-surface-200'}`}>
      <div className="flex items-start gap-3">
        {/* Checkbox for shortlisted */}
        {candidate.status === 'shortlisted' && onToggleSelect && (
          <input type="checkbox" checked={!!selected}
            onChange={() => onToggleSelect(candidate.id)}
            className="mt-1 w-4 h-4 accent-primary-600 cursor-pointer flex-shrink-0" />
        )}
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white text-sm font-bold">
            {candidate.name.slice(0, 2).toUpperCase()}
          </div>
          {rank && rank <= 3 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold bg-amber-400 text-white">{rank}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-semibold text-gray-900 text-sm truncate">{candidate.name}</h4>
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${cls}`}>
              {icon}{label}
            </span>
          </div>
          <p className="text-xs text-gray-400 truncate mt-0.5">{candidate.email || candidate.fileName}</p>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {candidate.extractionMethod && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border bg-violet-50 text-violet-700 border-violet-200">
                <Cpu size={9} />{candidate.extractionMethod === 'doctr' ? 'docTR' : 'PyMuPDF'}·{candidate.pages}p
              </span>
            )}
            <EmailBadge status={candidate.emailStatus} />
          </div>
        </div>
        {isDone && candidate.status !== 'error' && <ScoreRing score={candidate.score} />}
        {candidate.status === 'analyzing' && (
          <div className="w-14 h-14 flex items-center justify-center flex-shrink-0">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
              <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
            </div>
          </div>
        )}
      </div>

      {candidate.status === 'error' && (
        <div className="flex items-start gap-2 bg-red-50 rounded-xl p-2.5 text-xs text-red-600">
          <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" />{candidate.errorMessage || 'Analysis failed'}
        </div>
      )}

      {isDone && candidate.skills.length > 0 && candidate.status !== 'error' && (
        <div className="flex flex-wrap gap-1">
          {candidate.skills.slice(0, 5).map((sk) => (
            <span key={sk} className="px-1.5 py-0.5 bg-surface-50 border border-surface-200 rounded-md text-[11px] text-gray-600">{sk}</span>
          ))}
          {candidate.skills.length > 5 && <span className="text-[11px] text-gray-400 self-center">+{candidate.skills.length - 5}</span>}
        </div>
      )}

      {isDone && candidate.status !== 'error' && (
        <div>
          <div className="flex justify-between text-[11px] text-gray-500 mb-1">
            <span>Job Match</span>
            <span className={`font-semibold ${scoreTw(candidate.matchPercent)}`}>{candidate.matchPercent}%</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${candidate.matchPercent}%`, background: scoreColor(candidate.matchPercent) }} />
          </div>
        </div>
      )}

      {isDone && (
        <div className="flex items-center gap-2 pt-2 border-t border-surface-100">
          {candidate.status !== 'error' && (
            <button onClick={() => onView(candidate)}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors">
              <Eye size={12} />View Details
            </button>
          )}
          <select value={candidate.status}
            onChange={(e) => onStatusChange(candidate.id, e.target.value as CandidateStatus)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400">
            <option value="shortlisted">Shortlist</option>
            <option value="on_hold">Hold</option>
            <option value="rejected">Reject</option>
          </select>
        </div>
      )}
    </div>
  )
}

// ─── Candidate Detail Modal ───────────────────────────────────────────────────
function CandidateDetailModal({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  const [tab, setTab] = useState<'overview' | 'text'>('overview')
  const { label, cls } = statusCfg(candidate.status)
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center text-white font-bold text-lg">
              {candidate.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display font-bold text-gray-900">{candidate.name}</h2>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-xs text-gray-400">{candidate.email}</span>
                {candidate.phone && <span className="text-xs text-gray-400">· {candidate.phone}</span>}
                <EmailBadge status={candidate.emailStatus} />
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl"><X size={18} /></button>
        </div>
        <div className="flex gap-1 px-5 pt-3 flex-shrink-0">
          {(['overview', 'text'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-primary-600 text-white' : 'text-gray-500 hover:bg-surface-100'}`}>
              {t === 'text' ? 'Extracted Text' : 'Overview'}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {tab === 'overview' ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-surface-50 rounded-2xl p-4 text-center">
                  <p className="text-xs text-gray-500 mb-2">Score</p><ScoreRing score={candidate.score} size={64} />
                </div>
                <div className="bg-surface-50 rounded-2xl p-4 text-center">
                  <p className="text-xs text-gray-500 mb-2">Job Match</p><ScoreRing score={candidate.matchPercent} size={64} />
                </div>
                <div className={`rounded-2xl p-4 text-center border ${cls}`}>
                  <p className="text-xs text-gray-500 mb-1">Decision</p>
                  <p className="font-display font-bold text-sm mt-2">{label}</p>
                  {candidate.emailStatus === 'sent' && <p className="text-xs text-emerald-600 mt-1 flex items-center justify-center gap-1"><MailCheck size={11} />Email sent</p>}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5"><FileText size={14} />Summary</h3>
                <p className="text-sm text-gray-600 bg-surface-50 rounded-xl p-3 leading-relaxed">{candidate.summary}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-surface-50 rounded-xl p-3"><p className="text-xs font-semibold text-gray-500 mb-1">Experience</p><p className="text-sm text-gray-700">{candidate.experience}</p></div>
                <div className="bg-surface-50 rounded-xl p-3"><p className="text-xs font-semibold text-gray-500 mb-1">Education</p><p className="text-sm text-gray-700">{candidate.education}</p></div>
              </div>
              {candidate.skills.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Skills</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.map((sk) => <span key={sk} className="px-2.5 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium border border-primary-100">{sk}</span>)}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-emerald-700 mb-2 flex items-center gap-1"><CheckCircle size={13} />Strengths</h3>
                  <ul className="space-y-1.5">{candidate.strengths.map((s, i) => <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0 mt-1" />{s}</li>)}</ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-1"><AlertCircle size={13} />Gaps</h3>
                  <ul className="space-y-1.5">{candidate.weaknesses.map((w, i) => <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0 mt-1" />{w}</li>)}</ul>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5"><Sparkles size={14} className="text-primary-500" />AI Job Match Analysis</h3>
                <ul className="space-y-2">{candidate.jobMatchReasons.map((r, i) => <li key={i} className="text-xs text-gray-600 flex items-start gap-2 bg-surface-50 rounded-xl p-3"><span className="text-primary-500 font-bold mt-0.5">{i + 1}.</span>{r}</li>)}</ul>
              </div>
            </>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Cpu size={14} className="text-violet-600" />
                <span className="text-sm font-semibold text-gray-700">docTR Extracted Text</span>
              </div>
              {candidate.extractedText
                ? <pre className="text-xs text-gray-600 bg-surface-50 rounded-xl p-4 whitespace-pre-wrap font-mono leading-relaxed border border-surface-200 max-h-[400px] overflow-y-auto">{candidate.extractedText}</pre>
                : <div className="flex items-center gap-2 text-gray-400 bg-surface-50 rounded-xl p-6 justify-center"><Info size={16} /><span className="text-sm">No text stored</span></div>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Email Compose Modal ──────────────────────────────────────────────────────
function EmailComposeModal({
  candidates, job, onSend, onClose,
}: {
  candidates: Candidate[]
  job: Job
  onSend: (results: { id: string; success: boolean }[]) => void
  onClose: () => void
}) {
  const [template, setTemplate] = useState<EmailTemplate>({ subject: '', body: '' })
  const [hrName, setHrName] = useState(job.hrName || '')
  const [hrEmail, setHrEmail] = useState(job.hrEmail || '')
  const [companyName, setCompanyName] = useState(job.companyName || '')
  const [generating, setGenerating] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendProgress, setSendProgress] = useState(0)
  const [preview, setPreview] = useState(false)

  const previewCandidate = candidates[0]

  const fillPlaceholders = (text: string, name: string) =>
    text
      .replace(/{{CANDIDATE_NAME}}/g, name)
      .replace(/{{HR_NAME}}/g, hrName)
      .replace(/{{HR_EMAIL}}/g, hrEmail)
      .replace(/{{COMPANY_NAME}}/g, companyName)
      .replace(/{{JOB_TITLE}}/g, job.title)

  const handleGenerate = async () => {
    if (!companyName) return
    setGenerating(true)
    try {
      const tmpl = await generateEmailTemplate(
        { ...job, companyName, hrName, hrEmail },
        companyName
      )
      setTemplate(tmpl)
    } catch {
      setTemplate({
        subject: `You've been shortlisted for ${job.title} at ${companyName}`,
        body: `Dear {{CANDIDATE_NAME}},\n\nWe are pleased to inform you that your application for the position of {{JOB_TITLE}} at {{COMPANY_NAME}} has been reviewed and you have been shortlisted for the next stage of our recruitment process.\n\nWe were impressed with your profile and believe you could be a great fit for our team.\n\nOur HR team will reach out to you shortly to schedule an interview. If you have any questions, please feel free to contact us at {{HR_EMAIL}}.\n\nBest regards,\n{{HR_NAME}}\nHR Team, {{COMPANY_NAME}}`,
      })
    } finally { setGenerating(false) }
  }

  const handleSend = async () => {
    if (!hrEmail || !hrName || !companyName || !template.subject || !template.body) return
    setSending(true)
    setSendProgress(0)
    const results: { id: string; success: boolean }[] = []

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i]
      try {
        const res = await sendShortlistEmail({
          to: c.email,
          candidateName: c.name,
          subject: template.subject,
          body: template.body,
          hrName, hrEmail, companyName,
          jobTitle: job.title,
        })
        results.push({ id: c.id, success: res.success })
      } catch {
        results.push({ id: c.id, success: false })
      }
      setSendProgress(Math.round(((i + 1) / candidates.length) * 100))
    }

    setSending(false)
    onSend(results)
  }

  const validEmails = candidates.filter((c) => c.email)
  const noEmail = candidates.filter((c) => !c.email)
  const canSend = hrEmail && hrName && companyName && template.subject && template.body && validEmails.length > 0

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && !sending && onClose()}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center"><Mail size={20} className="text-primary-600" /></div>
            <div>
              <h2 className="font-display font-bold text-gray-900">Send Shortlist Emails</h2>
              <p className="text-xs text-gray-500">{validEmails.length} candidate{validEmails.length !== 1 ? 's' : ''} with email · {noEmail.length} missing email</p>
            </div>
          </div>
          {!sending && <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl"><X size={18} /></button>}
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Recipient list */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Recipients ({validEmails.length})</h3>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-surface-50 rounded-xl border border-surface-200">
              {candidates.map((c) => (
                <span key={c.id} className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${c.email ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-500 border border-red-200'}`}>
                  {c.email ? <CheckCircle size={10} /> : <AlertTriangle size={10} />}
                  {c.name}{c.email ? ` <${c.email}>` : ' (no email)'}
                </span>
              ))}
            </div>
            {noEmail.length > 0 && (
              <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1"><AlertTriangle size={11} />{noEmail.length} candidate(s) without email will be skipped</p>
            )}
          </div>

          {/* HR Info */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Company Name *</label>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input" placeholder="Acme Corp" />
            </div>
            <div>
              <label className="label">HR Name *</label>
              <input value={hrName} onChange={(e) => setHrName(e.target.value)} className="input" placeholder="Sarah HR" />
            </div>
            <div>
              <label className="label">HR Email *</label>
              <input value={hrEmail} onChange={(e) => setHrEmail(e.target.value)} type="email" className="input" placeholder="hr@company.com" />
            </div>
          </div>

          {/* Template */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">Email Template</h3>
              <div className="flex gap-2">
                <button onClick={() => setPreview(!preview)}
                  className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 font-medium px-2 py-1 border border-surface-200 rounded-lg hover:bg-surface-50">
                  <Eye size={12} />{preview ? 'Edit' : 'Preview'}
                </button>
                <button onClick={handleGenerate} disabled={generating || !companyName}
                  className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 font-medium px-2 py-1 border border-primary-200 rounded-lg hover:bg-primary-50 disabled:opacity-50">
                  <Sparkles size={12} />{generating ? 'Generating…' : 'Generate with AI'}
                </button>
              </div>
            </div>

            {preview && previewCandidate ? (
              <div className="bg-surface-50 border border-surface-200 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-gray-500">PREVIEW — {previewCandidate.name}</p>
                <p className="text-sm font-semibold text-gray-800">Subject: {fillPlaceholders(template.subject, previewCandidate.name)}</p>
                <div className="border-t border-surface-200 pt-2">
                  <pre className="text-xs text-gray-600 whitespace-pre-wrap font-sans leading-relaxed">
                    {fillPlaceholders(template.body, previewCandidate.name)}
                  </pre>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="label">Subject *</label>
                  <input value={template.subject} onChange={(e) => setTemplate((t) => ({ ...t, subject: e.target.value }))}
                    className="input" placeholder="You've been shortlisted for {{JOB_TITLE}} at {{COMPANY_NAME}}" />
                  <p className="text-[10px] text-gray-400 mt-1">Use: {'{{CANDIDATE_NAME}}'} {'{{JOB_TITLE}}'} {'{{COMPANY_NAME}}'} {'{{HR_NAME}}'} {'{{HR_EMAIL}}'}</p>
                </div>
                <div>
                  <label className="label">Email Body *</label>
                  <textarea value={template.body} onChange={(e) => setTemplate((t) => ({ ...t, body: e.target.value }))}
                    className="input resize-none font-mono text-xs" rows={8}
                    placeholder="Dear {{CANDIDATE_NAME}},&#10;&#10;We are pleased to inform you..." />
                </div>
              </>
            )}
          </div>

          {/* Sending progress */}
          {sending && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Send size={14} className="text-blue-600 animate-pulse" />
                <span className="text-sm font-semibold text-blue-700">Sending emails… {sendProgress}%</span>
              </div>
              <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${sendProgress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t border-gray-100 flex-shrink-0">
          <p className="text-xs text-gray-400">Emails sent via your Python backend SMTP</p>
          <div className="flex gap-2">
            {!sending && <button onClick={onClose} className="btn-secondary">Cancel</button>}
            <button onClick={handleSend} disabled={!canSend || sending}
              className="btn-primary flex items-center gap-2 disabled:opacity-50">
              {sending ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
              {sending ? `Sending ${sendProgress}%…` : `Send to ${validEmails.length} Candidate${validEmails.length !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── STEP 1: Job Setup ────────────────────────────────────────────────────────
function JobSetup({ onComplete }: { onComplete: (job: Job) => void }) {
  const [form, setForm] = useState({
    title: '', department: '', requiredSkills: '', experienceMin: '2', experienceMax: '5',
    education: "Bachelor's degree", location: '', description: '',
    companyName: '', hrName: '', hrEmail: '',
  })
  const [generating, setGenerating] = useState(false)
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleGenerate = async () => {
    if (!form.title || !form.department) return
    setGenerating(true)
    try {
      const desc = await generateJobDescription(
        form.title, form.department,
        form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        Number(form.experienceMin), Number(form.experienceMax)
      )
      set('description', desc)
    } catch {
      set('description', `We are looking for a talented ${form.title} to join our ${form.department} team with ${form.experienceMin}–${form.experienceMax} years of experience.`)
    } finally { setGenerating(false) }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-surface-200">
          <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
            <Briefcase size={20} className="text-primary-600" />
          </div>
          <div>
            <h2 className="font-display font-bold text-gray-900">Define the Job</h2>
            <p className="text-sm text-gray-500">AI matches resumes against these requirements and sends emails</p>
          </div>
        </div>

        {/* Company / HR Info */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Building2 size={13} />Company & HR Info (for emails)</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Company Name</label>
              <input value={form.companyName} onChange={(e) => set('companyName', e.target.value)} className="input" placeholder="Acme Corp" />
            </div>
            <div>
              <label className="label">HR Name</label>
              <input value={form.hrName} onChange={(e) => set('hrName', e.target.value)} className="input" placeholder="Sarah HR" />
            </div>
            <div>
              <label className="label">HR Email</label>
              <input value={form.hrEmail} onChange={(e) => set('hrEmail', e.target.value)} type="email" className="input" placeholder="hr@company.com" />
            </div>
          </div>
        </div>

        {/* Job Details */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Briefcase size={13} />Job Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Job Title *</label>
              <input value={form.title} onChange={(e) => set('title', e.target.value)} className="input" placeholder="e.g. Senior React Developer" />
            </div>
            <div>
              <label className="label">Department *</label>
              <input value={form.department} onChange={(e) => set('department', e.target.value)} className="input" placeholder="e.g. Engineering" />
            </div>
            <div className="col-span-2">
              <label className="label">Required Skills (comma-separated)</label>
              <input value={form.requiredSkills} onChange={(e) => set('requiredSkills', e.target.value)} className="input" placeholder="React, TypeScript, Node.js" />
            </div>
            <div>
              <label className="label">Min Experience (yrs)</label>
              <input value={form.experienceMin} onChange={(e) => set('experienceMin', e.target.value)} type="number" className="input" min={0} />
            </div>
            <div>
              <label className="label">Max Experience (yrs)</label>
              <input value={form.experienceMax} onChange={(e) => set('experienceMax', e.target.value)} type="number" className="input" />
            </div>
            <div>
              <label className="label">Education</label>
              <select value={form.education} onChange={(e) => set('education', e.target.value)} className="input">
                <option>Bachelor's degree</option><option>Master's degree</option>
                <option>Any degree</option><option>No specific requirement</option>
              </select>
            </div>
            <div>
              <label className="label">Location</label>
              <input value={form.location} onChange={(e) => set('location', e.target.value)} className="input" placeholder="Chennai / Remote" />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Job Description</label>
            <button onClick={handleGenerate} disabled={generating || !form.title}
              className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 font-medium disabled:opacity-50">
              <Sparkles size={12} />{generating ? 'Generating…' : 'Generate with AI'}
            </button>
          </div>
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)}
            className="input resize-none" rows={3} placeholder="Describe the role…" />
        </div>

        <button onClick={() => {
          if (!form.title || !form.department) return
          onComplete({
            id: uid(), title: form.title, department: form.department,
            description: form.description,
            requiredSkills: form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
            experienceMin: Number(form.experienceMin), experienceMax: Number(form.experienceMax),
            education: form.education, location: form.location,
            createdAt: new Date().toISOString(),
            companyName: form.companyName, hrName: form.hrName, hrEmail: form.hrEmail,
          })
        }} disabled={!form.title || !form.department}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3">
          Continue to Upload Resumes <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

// ─── STEP 2: Upload & Analyze ─────────────────────────────────────────────────
function UploadAnalyze({ job, candidates, onAdd, onUpdate, onDone, onBack }: {
  job: Job; candidates: Candidate[]
  onAdd: (c: Candidate) => void; onUpdate: (c: Candidate) => void
  onDone: () => void; onBack: () => void
}) {
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [currentFile, setCurrentFile] = useState('')
  const [currentStep, setCurrentStep] = useState<'extracting' | 'analyzing' | ''>('')
  const fileRef = useRef<HTMLInputElement>(null)

  const processFiles = async (files: FileList | File[]) => {
    const pdfs = Array.from(files).filter((f) => f.type === 'application/pdf')
    if (!pdfs.length) return
    setProcessing(true)
    for (const file of pdfs) {
      const placeholder: Candidate = {
        id: uid(), name: file.name.replace(/\.pdf$/i, ''), email: '',
        fileName: file.name, uploadedAt: new Date().toISOString(),
        status: 'analyzing', score: 0, matchPercent: 0,
        skills: [], experience: '', education: '', summary: '',
        strengths: [], weaknesses: [], jobMatchReasons: [],
        emailStatus: 'not_sent',
      }
      onAdd(placeholder)
      setCurrentFile(file.name)
      setCurrentStep('extracting')
      try {
        const result = await analyzeResume(file, job)
        onUpdate({ ...placeholder, ...result.candidate, extractedText: result.extractedText, pages: result.pages, extractionMethod: result.extractionMethod, fileName: file.name, uploadedAt: placeholder.uploadedAt, emailStatus: 'not_sent' })
      } catch (err) {
        onUpdate({ ...placeholder, status: 'error', errorMessage: err instanceof Error ? err.message : 'Analysis failed' })
      }
      setCurrentStep('')
    }
    setProcessing(false); setCurrentFile('')
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false); processFiles(e.dataTransfer.files)
  }, [job])

  const analyzed = candidates.filter((c) => !['analyzing', 'pending'].includes(c.status)).length
  const shortlisted = candidates.filter((c) => c.status === 'shortlisted').length
  const allDone = candidates.length > 0 && analyzed === candidates.length

  return (
    <div className="space-y-5">
      <div className="card flex items-center gap-4">
        <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0"><Briefcase size={16} className="text-primary-600" /></div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900">{job.title}</p>
          <p className="text-xs text-gray-500">{job.department} · {job.experienceMin}–{job.experienceMax} yrs</p>
          <div className="flex flex-wrap gap-1 mt-1">{job.requiredSkills.map((sk) => <span key={sk} className="px-1.5 py-0.5 bg-primary-50 text-primary-600 rounded-md text-xs border border-primary-100">{sk}</span>)}</div>
        </div>
        <button onClick={onBack} className="btn-secondary text-sm flex items-center gap-1.5 flex-shrink-0"><ArrowLeft size={14} />Change Job</button>
      </div>

      {candidates.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { l: 'Uploaded', v: candidates.length, c: 'text-gray-700 bg-gray-50' },
            { l: 'Analyzed', v: analyzed, c: 'text-blue-600 bg-blue-50' },
            { l: 'Shortlisted', v: shortlisted, c: 'text-emerald-600 bg-emerald-50' },
            { l: 'Rejected', v: candidates.filter((c) => c.status === 'rejected').length, c: 'text-red-500 bg-red-50' },
          ].map((s) => (
            <div key={s.l} className={`card py-3 px-4 border-0 ${s.c}`}>
              <p className="text-xs font-medium mb-1">{s.l}</p>
              <p className={`text-2xl font-display font-bold`}>{s.v}</p>
            </div>
          ))}
        </div>
      )}

      <div onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)}
        onDrop={onDrop} onClick={() => !processing && fileRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${processing ? 'cursor-wait border-blue-300 bg-blue-50/40' : dragging ? 'cursor-copy border-primary-500 bg-primary-50' : 'cursor-pointer border-surface-300 bg-white hover:border-primary-400 hover:bg-primary-50/30'}`}>
        <input ref={fileRef} type="file" accept=".pdf" multiple className="hidden"
          onChange={(e) => e.target.files && processFiles(e.target.files)} />
        {processing ? (
          <div className="space-y-3">
            <div className="w-14 h-14 mx-auto relative">
              <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
              <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center"><Cpu size={18} className="text-blue-500" /></div>
            </div>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{currentFile}</p>
              <p className="text-xs text-blue-600 font-medium mt-1">
                {currentStep === 'extracting' ? '📄 docTR extracting text from PDF…' : '🤖 Claude AI analyzing candidate…'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto"><Upload size={24} className="text-primary-400" /></div>
            <div>
              <h3 className="font-display font-semibold text-gray-800">Drop PDF resumes here</h3>
              <p className="text-sm text-gray-500 mt-1">Each PDF → <strong>docTR OCR</strong> → <strong>Claude AI</strong> analysis → auto-shortlist</p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium">
              <FileSearch size={15} />Browse PDFs
            </div>
          </div>
        )}
      </div>

      {candidates.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="section-title">Candidates ({candidates.length})</h3>
            {allDone && <button onClick={onDone} className="btn-primary flex items-center gap-2">View Full Results <ChevronRight size={16} /></button>}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {candidates.map((c) => <CandidateCard key={c.id} candidate={c} onView={() => {}} onStatusChange={() => {}} />)}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── STEP 3: Results + Email ──────────────────────────────────────────────────
function Results({ job, candidates, onStatusChange, onAddMore, onReset }: {
  job: Job; candidates: Candidate[]
  onStatusChange: (id: string, s: CandidateStatus) => void
  onAddMore: () => void; onReset: () => void
}) {
  const [filter, setFilter] = useState<CandidateStatus | 'all'>('all')
  const [sort, setSort] = useState<'match' | 'score' | 'name'>('match')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Candidate | null>(null)
  const [emailModal, setEmailModal] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [emailResults, setEmailResults] = useState<{ sent: number; failed: number } | null>(null)

  const shortlisted = candidates.filter((c) => c.status === 'shortlisted')

  const filtered = candidates
    .filter((c) => filter === 'all' || c.status === filter)
    .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.skills.some((s) => s.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => sort === 'match' ? b.matchPercent - a.matchPercent : sort === 'score' ? b.score - a.score : a.name.localeCompare(b.name))

  const toggleSelect = (id: string) => setSelectedIds((prev) => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n
  })
  const selectAll = () => setSelectedIds(new Set(shortlisted.map((c) => c.id)))
  const clearSelect = () => setSelectedIds(new Set())

  const emailTargets = selectedIds.size > 0
    ? shortlisted.filter((c) => selectedIds.has(c.id))
    : shortlisted

  const handleEmailSend = (results: { id: string; success: boolean }[]) => {
    const sentIds = results.filter((r) => r.success).map((r) => r.id)
    const failIds = results.filter((r) => !r.success).map((r) => r.id)
    sentIds.forEach((id) => {
      const c = candidates.find((x) => x.id === id)
      if (c) onStatusChange(id, c.status) // trigger re-render
    })
    // Update email status on candidates
    results.forEach((r) => {
      const c = candidates.find((x) => x.id === r.id)
      if (c) {
        c.emailStatus = r.success ? 'sent' : 'failed'
        c.emailSentAt = r.success ? new Date().toISOString() : undefined
      }
    })
    setEmailResults({ sent: sentIds.length, failed: failIds.length })
    setEmailModal(false)
    setSelectedIds(new Set())
  }

  const exportCSV = () => {
    const rows = [
      ['Name', 'Email', 'Phone', 'Score', 'Match%', 'Status', 'Email Sent', 'Experience', 'Education', 'Skills'].join(','),
      ...candidates.map((c) => [
        `"${c.name}"`, `"${c.email}"`, `"${c.phone || ''}"`,
        c.score, `${c.matchPercent}%`, c.status,
        c.emailStatus === 'sent' ? 'Yes' : 'No',
        `"${c.experience}"`, `"${c.education}"`, `"${c.skills.join('; ')}"`,
      ].join(',')),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows], { type: 'text/csv' }))
    a.download = `${job.title.replace(/\s+/g, '_')}_candidates.csv`
    a.click()
  }

  const avgScore = candidates.length ? Math.round(candidates.reduce((s, c) => s + c.score, 0) / candidates.length) : 0
  const avgMatch = candidates.length ? Math.round(candidates.reduce((s, c) => s + c.matchPercent, 0) / candidates.length) : 0
  const emailSentCount = candidates.filter((c) => c.emailStatus === 'sent').length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">{job.title} — Results</h1>
          <p className="text-sm text-gray-500">{job.department} · {candidates.length} candidates analyzed</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={onAddMore} className="btn-secondary flex items-center gap-2"><Plus size={14} />Add More</button>
          <button onClick={exportCSV} className="btn-secondary flex items-center gap-2"><Download size={14} />Export CSV</button>
          <button onClick={onReset} className="btn-secondary flex items-center gap-2"><RefreshCw size={14} />New Session</button>
        </div>
      </div>

      {/* Email success banner */}
      {emailResults && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${emailResults.failed === 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
          <MailCheck size={16} />
          <span className="text-sm font-medium">
            {emailResults.sent} email{emailResults.sent !== 1 ? 's' : ''} sent successfully
            {emailResults.failed > 0 && ` · ${emailResults.failed} failed`}
          </span>
          <button onClick={() => setEmailResults(null)} className="ml-auto"><X size={14} /></button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: candidates.length, icon: <Users size={16} />, c: 'bg-primary-50 text-primary-600' },
          { label: 'Shortlisted', value: shortlisted.length, icon: <Star size={16} />, c: 'bg-emerald-50 text-emerald-600' },
          { label: 'Avg Score', value: avgScore, icon: <TrendingUp size={16} />, c: 'bg-violet-50 text-violet-600' },
          { label: 'Avg Match', value: `${avgMatch}%`, icon: <Sparkles size={16} />, c: 'bg-amber-50 text-amber-600' },
          { label: 'Emails Sent', value: emailSentCount, icon: <MailCheck size={16} />, c: 'bg-teal-50 text-teal-600' },
        ].map((s) => (
          <div key={s.label} className="card py-3 px-4">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${s.c}`}>{s.icon}</div>
            <p className="text-xl font-display font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Email action bar */}
      {shortlisted.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-primary-50 to-emerald-50 border border-primary-200 rounded-2xl flex-wrap">
          <div className="flex items-center gap-2">
            <Mail size={18} className="text-primary-600" />
            <span className="font-semibold text-gray-800 text-sm">
              {shortlisted.length} shortlisted candidate{shortlisted.length !== 1 ? 's' : ''} ready for notification
            </span>
          </div>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            {selectedIds.size > 0 && (
              <span className="text-xs text-primary-600 font-medium">{selectedIds.size} selected</span>
            )}
            <button onClick={selectAll} className="text-xs text-gray-600 hover:text-gray-900 underline">Select all</button>
            {selectedIds.size > 0 && <button onClick={clearSelect} className="text-xs text-gray-400 hover:text-gray-600 underline">Clear</button>}
            <button onClick={() => setEmailModal(true)}
              className="btn-primary flex items-center gap-2">
              <Send size={14} />
              {selectedIds.size > 0 ? `Email ${selectedIds.size} Selected` : `Email All ${shortlisted.length}`}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or skill…" className="input pl-8 py-2 text-sm" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(['all', 'shortlisted', 'on_hold', 'rejected'] as const).map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors ${filter === s ? 'bg-primary-600 text-white' : 'bg-white border border-surface-200 text-gray-600 hover:bg-surface-50'}`}>
              {s === 'all' ? `All (${candidates.length})` : `${s.replace('_', ' ')} (${candidates.filter((c) => c.status === s).length})`}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <SlidersHorizontal size={14} className="text-gray-400" />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="input w-auto text-sm py-1.5">
            <option value="match">Job Match</option>
            <option value="score">Score</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12"><Users size={40} className="text-gray-200 mx-auto mb-3" /><p className="text-gray-400 text-sm">No candidates match</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <CandidateCard key={c.id} candidate={c}
              rank={sort === 'match' && filter === 'all' ? i + 1 : undefined}
              selected={selectedIds.has(c.id)}
              onView={(cand) => setSelected(cand)}
              onStatusChange={onStatusChange}
              onToggleSelect={toggleSelect} />
          ))}
        </div>
      )}

      {selected && <CandidateDetailModal candidate={selected} onClose={() => setSelected(null)} />}
      {emailModal && (
        <EmailComposeModal
          candidates={emailTargets}
          job={job}
          onSend={handleEmailSend}
          onClose={() => setEmailModal(false)} />
      )}
    </div>
  )
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function ATSPage() {
  const [step, setStep] = useState<ATSStep>('setup')
  const [job, setJob] = useState<Job | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])

  const stepOrder: ATSStep[] = ['setup', 'upload', 'results']
  const stepLabels: Record<ATSStep, string> = { setup: 'Job Setup', upload: 'Upload & Analyze', results: 'Results & Email' }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center"><Cpu size={20} className="text-white" /></div>
        <div>
          <h1 className="page-title">AI Applicant Tracking System</h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {stepOrder.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${step === s ? 'bg-primary-600 text-white' : stepOrder.indexOf(step) > i ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-gray-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${step === s ? 'bg-white/20' : ''}`}>{i + 1}</span>
              <span className="hidden sm:inline">{stepLabels[s]}</span>
            </div>
            {i < stepOrder.length - 1 && <ChevronRight size={14} className="text-gray-300" />}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 px-4 py-3 bg-violet-50 border border-violet-200 rounded-xl text-sm text-violet-700">
        <Info size={15} className="flex-shrink-0" />
        <span><strong>PDF</strong> → <strong>Analyze</strong> → <strong>Claude AI</strong> analysis → <strong>SMTP email</strong> </span>
      </div>

      {step === 'setup' && <JobSetup onComplete={(j) => { setJob(j); setStep('upload') }} />}
      {step === 'upload' && job && (
        <UploadAnalyze job={job} candidates={candidates}
          onAdd={(c) => setCandidates((p) => [...p, c])}
          onUpdate={(c) => setCandidates((p) => p.map((x) => x.id === c.id ? c : x))}
          onDone={() => setStep('results')} onBack={() => setStep('setup')} />
      )}
      {step === 'results' && job && (
        <Results job={job} candidates={candidates}
          onStatusChange={(id, s) => setCandidates((p) => p.map((c) => c.id === id ? { ...c, status: s } : c))}
          onAddMore={() => setStep('upload')} onReset={() => { setJob(null); setCandidates([]); setStep('setup') }} />
      )}
    </div>
  )
}
