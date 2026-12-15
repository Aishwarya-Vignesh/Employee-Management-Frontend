import axios from 'axios';
import { atsAPI } from './api';
import type { Job, Candidate, EmailTemplate } from '../types/ats';
import { store } from '@/store';

// ─── Step 1: Extract PDF text via Python / docTR backend ─────────────────────
export async function extractTextFromPDF(file: File): Promise<{
  text: string; pages: number; method: string;
}> {
  const res = await atsAPI.extractPDF(file);
  return res.data;
}

// ─── Step 2: Analyze extracted text with Claude AI ───────────────────────────
export async function analyzeCandidateText(
  extractedText: string,
  fileName: string,
  job: Job
): Promise<Omit<Candidate, 'id' | 'uploadedAt' | 'fileName'>> {
  const prompt = `You are an expert HR recruiter and ATS system. Analyze the resume text below against the job requirements and return structured JSON.

JOB REQUIREMENTS:
- Title: ${job.title}
- Department: ${job.department}
- Required Skills: ${job.requiredSkills.join(', ')}
- Experience: ${job.experienceMin}–${job.experienceMax} years
- Education: ${job.education}
- Description: ${job.description}

RESUME TEXT (extracted via docTR OCR):
---
${extractedText.slice(0, 6000)}
---

Respond ONLY with a valid JSON object (no markdown, no backticks, no explanation):
{
  "name": "candidate full name (use filename '${fileName}' as fallback)",
  "email": "email address or empty string",
  "phone": "phone number or empty string",
  "score": <0-100 overall candidate quality>,
  "matchPercent": <0-100 match against THIS specific job>,
  "status": "<shortlisted if matchPercent >= 65, else rejected>",
  "skills": ["skill1", "skill2"],
  "experience": "X years in [field], previously at [companies]",
  "education": "Degree, University, Year",
  "summary": "2-3 sentence professional summary",
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["gap1", "gap2"],
  "jobMatchReasons": ["reason 1", "reason 2", "reason 3"]
}`;
  const token = store.getState().auth.token;
 const res = await axios.post(
  `http://localhost:3001/api/resume-analyzer/gemini-proxy`,
  {
    prompt,
    maxTokens: 1000
  },
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);

  const raw = res.data.content
    .map((b: { type: string; text?: string }) => (b.type === 'text' ? b.text : ''))
    .join('').trim().replace(/```json|```/g, '').trim();

  return JSON.parse(raw);
}

// ─── Full pipeline: docTR extract → Claude analyze ───────────────────────────
export async function analyzeResume(file: File, job: Job) {
  const { text, pages, method } = await extractTextFromPDF(file);
  if (!text || text.trim().length < 50)
    throw new Error('Could not extract readable text. Ensure the PDF is not image-only or password-protected.');
  const candidate = await analyzeCandidateText(text, file.name, job);
  return { candidate, extractedText: text, pages, extractionMethod: method };
}

// ─── Generate email template via Claude ──────────────────────────────────────
export async function generateEmailTemplate(job: Job, companyName: string): Promise<EmailTemplate> {
  const prompt = `Write a professional shortlisting email from ${companyName} for the position of ${job.title} in ${job.department} department.

Requirements:
- Congratulate the candidate on being shortlisted
- Mention next steps (interview scheduling)
- Warm, professional, concise (150-200 words)
- Placeholders: {{CANDIDATE_NAME}}, {{HR_NAME}}, {{HR_EMAIL}}, {{COMPANY_NAME}}, {{JOB_TITLE}}

Respond ONLY with valid JSON (no markdown):
{"subject": "...", "body": "..."}`;

 const token = store.getState().auth.token;
 const res = await axios.post(
  `http://localhost:3001/api/resume-analyzer/gemini-proxy`,
  {
    prompt,
    maxTokens: 1000
  },
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);
  const raw = res.data.content[0]?.text?.replace(/```json|```/g, '').trim() || '{}';
  try {
    return JSON.parse(raw);
  } catch {
    return {
      subject: `You've been shortlisted for {{JOB_TITLE}} at {{COMPANY_NAME}}`,
      body: `Dear {{CANDIDATE_NAME}},\n\nWe are pleased to inform you that your application for the position of {{JOB_TITLE}} at {{COMPANY_NAME}} has been shortlisted.\n\nOur HR team will reach out shortly to schedule an interview. For any queries, contact us at {{HR_EMAIL}}.\n\nBest regards,\n{{HR_NAME}}\nHR Team, {{COMPANY_NAME}}`,
    };
  }
}

// ─── Send shortlist email via Python SMTP backend ─────────────────────────────
export async function sendShortlistEmail(params: {
  to: string; candidateName: string; subject: string; body: string;
  hrName: string; hrEmail: string; companyName: string; jobTitle: string;
}): Promise<{ success: boolean; message: string }> {
  const fill = (t: string) => t
    .replace(/{{CANDIDATE_NAME}}/g, params.candidateName)
    .replace(/{{HR_NAME}}/g, params.hrName)
    .replace(/{{HR_EMAIL}}/g, params.hrEmail)
    .replace(/{{COMPANY_NAME}}/g, params.companyName)
    .replace(/{{JOB_TITLE}}/g, params.jobTitle);

  try {
    const res = await atsAPI.sendEmail({
      to: params.to,
      subject: fill(params.subject),
      body: fill(params.body),
      hr_name: params.hrName,
      hr_email: params.hrEmail,
    });
    return { success: true, message: res.data.message || 'Email sent' };
  } catch (err: any) {
    return { success: false, message: err?.response?.data?.detail || 'Email failed' };
  }
}

// ─── Generate job description via Claude ─────────────────────────────────────
export async function generateJobDescription(
  title: string, department: string, skills: string[], expMin: number, expMax: number
): Promise<string> {
  const token = store.getState().auth.token;
 const res = await axios.post(
  `http://localhost:3001/api/resume-analyzer/gemini-proxy`,
  {
    prompt,
    maxTokens: 1000
  },
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);
  return res.data.content?.[0]?.text || '';
}
