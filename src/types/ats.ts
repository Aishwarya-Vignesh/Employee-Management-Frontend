export type CandidateStatus = 'analyzing' | 'shortlisted' | 'rejected' | 'on_hold' | 'pending' | 'error'
export type EmailStatus = 'not_sent' | 'sending' | 'sent' | 'failed'

export interface Candidate {
  id: string
  name: string
  email: string
  phone?: string
  fileName: string
  uploadedAt: string
  status: CandidateStatus
  score: number
  matchPercent: number
  skills: string[]
  experience: string
  education: string
  summary: string
  strengths: string[]
  weaknesses: string[]
  jobMatchReasons: string[]
  extractedText?: string
  pages?: number
  extractionMethod?: string
  errorMessage?: string
  emailStatus?: EmailStatus
  emailSentAt?: string
}

export interface Job {
  id: string
  title: string
  department: string
  description: string
  requiredSkills: string[]
  experienceMin: number
  experienceMax: number
  education: string
  location: string
  createdAt: string
  companyName?: string
  hrName?: string
  hrEmail?: string
}

export interface EmailTemplate {
  subject: string
  body: string
}

export type ATSStep = 'setup' | 'upload' | 'results'
