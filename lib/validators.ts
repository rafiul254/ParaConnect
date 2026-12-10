import { z } from 'zod';

export const reportIssueSchema = z.object({
  title: z.string().min(3, 'Title too short').max(120),
  titleEn: z.string().max(120).optional(),
  description: z.string().min(5, 'Description too short').max(2000),
  descriptionEn: z.string().max(2000).optional(),
  category: z.enum(['road', 'drain', 'streetlight', 'waste', 'water', 'electricity', 'mosquito', 'other']),
  severity: z.enum(['low', 'medium', 'high']),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().min(2).max(200),
  photoUrl: z.string().optional(),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(100),
});
