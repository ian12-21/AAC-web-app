import { z } from 'zod';
import type {
  AddMemberRequest,
  CreateCardRequest,
  CreateCategoryRequest,
  ReorderRequest,
  UpdateCardRequest,
  UpdateCategoryRequest,
} from './types/api.js';

const imageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('upload'),
    base64: z.string().min(1),
    contentType: z.enum(['image/jpeg', 'image/png']),
  }),
  z.object({ type: z.literal('arasaac'), id: z.number().int().positive() }),
]);

const audioSchema = z.object({
  base64: z.string().min(1),
  contentType: z.enum(['audio/webm', 'audio/mp4', 'audio/wav']), // wav: učitana datoteka
});

const order = z.number().int().min(0).max(10_000);

const categoryObject = z.object({
  name: z.string().trim().min(1).max(40),
  order,
  image: imageSchema,
});

const cardObject = z.object({
  categoryId: z.string().min(1),
  label: z.string().trim().min(1).max(50),
  speakText: z.string().trim().max(200).optional(), // prazno = izgovori natpis
  order,
  image: imageSchema,
  audio: audioSchema.nullable().optional(),
});

// `z.ZodType<...>` tjera shemu da odgovara API ugovoru: ako se ugovor promijeni, a shema ne,
// backend se neće kompajlirati. `order` je kod dodavanja neobavezan (server stavi na kraj).
export const createCategorySchema: z.ZodType<CreateCategoryRequest> = categoryObject.extend({
  order: order.optional(),
});
export const updateCategorySchema: z.ZodType<UpdateCategoryRequest> = categoryObject.partial();

export const createCardSchema: z.ZodType<CreateCardRequest> = cardObject.extend({ order: order.optional() });
export const updateCardSchema: z.ZodType<UpdateCardRequest> = cardObject.partial();

export const reorderSchema: z.ZodType<ReorderRequest> = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1)
    .max(500)
    .refine(ids => new Set(ids).size === ids.length, 'Ponovljeni ID'),
});

// ?q= iz URL-a: Express ga može dati i kao niz (?q=a&q=b), pa i to odbijemo
export const arasaacQuerySchema = z.object({ q: z.string().trim().min(1).max(100) });

export const addMemberSchema: z.ZodType<AddMemberRequest> = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  role: z.enum(['admin', 'member']),
});
