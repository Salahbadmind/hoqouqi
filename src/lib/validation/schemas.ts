import { z } from 'zod';
import { ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from '@/src/config/app.ts';

export const strongPasswordSchema = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
  .max(128)
  .refine((val) => /[A-Z]/.test(val) && /[a-z]/.test(val) && /\d/.test(val), {
    message: 'Le mot de passe doit inclure une majuscule, une minuscule et un chiffre.',
  });

export const onboardingClientSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional(),
  wilayaCode: z.string().min(2).max(4).optional(),
  city: z.string().trim().max(100).optional(),
});

export const onboardingProfessionalSchema = z.object({
  category: z.enum(['lawyer', 'notary', 'bailiff']),
  fullName: z.string().trim().min(2).max(120),
  officeName: z.string().trim().min(2).max(160),
  wilayaCode: z.string().min(2).max(4),
  city: z.string().trim().min(1).max(100),
  officeAddress: z.string().trim().min(3).max(300),
  officePhone: z.string().trim().min(6).max(40),
  whatsappNumber: z.string().trim().max(40).optional(),
  registrationNumber: z.string().trim().min(2).max(80),
  chamberOrBarName: z.string().trim().min(2).max(160),
  evidenceSummary: z.string().trim().min(5).max(1500),
  specialties: z.array(z.string()).min(1).max(10),
  languages: z.array(z.enum(['fr', 'ar', 'en'])).min(1).max(3),
  bio: z.string().trim().min(10).max(2000),
  portfolioSummary: z.string().trim().max(3000).optional(),
  remoteAvailable: z.boolean(),
  inPersonAvailable: z.boolean(),
});

export const legalRequestSchema = z.object({
  category: z.enum(['lawyer', 'notary', 'bailiff']),
  specialty: z.string().min(1).max(120),
  wilayaCode: z.string().min(1).max(4),
  city: z.string().trim().max(100).optional(),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(4000),
  preferredContactMethod: z.enum(['messaging', 'appointment', 'phone']),
  mode: z.enum(['remote', 'in_person']),
  department: z.string().trim().max(100).optional(),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2500),
  honeypot: z.string().max(0).optional(),
});

export function validateDocumentFile(file: File): { valid: boolean; reason?: string } {
  if (!file || !file.name) {
    return { valid: false, reason: 'invalid_file' };
  }
  const lower = file.name.toLowerCase();
  const forbiddenExtensions = ['.exe', '.bat', '.cmd', '.sh', '.js', '.msi', '.dll', '.php', '.html', '.svg'];
  if (forbiddenExtensions.some((ext) => lower.endsWith(ext))) {
    return { valid: false, reason: 'forbidden_extension' };
  }
  if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number])) {
    return { valid: false, reason: 'unsupported_mime' };
  }
  if (file.size <= 0 || file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return { valid: false, reason: 'file_too_large' };
  }
  return { valid: true };
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\- ]/g, '_').slice(0, 180);
}
