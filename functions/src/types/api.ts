// functions/src/types/api.ts
// API ugovor između frontenda i backenda.
// Samo tipovi: frontend ih uvozi s `import type`, pa pri buildu nestanu.

export type Role = 'admin' | 'member';

export interface Category {
  id: string;
  name: string;
  imageUrl: string;
  order: number;
}

export interface Card {
  id: string;
  categoryId: string;
  label: string;            // tekst na kartici
  speakText: string | null; // što se izgovara, ako se razlikuje od natpisa
  imageUrl: string;
  audioUrl: string | null;  // snimljeni glas
  order: number;
}

export interface Board {
  categories: Category[];
  cards: Card[];
}

export interface Me {
  email: string;
  role: Role;
  institution: { id: string; name: string };
}

export interface Member {
  uid: string;
  email: string;
  role: Role;
}

// Slika je ILI vlastita fotografija ILI ARASAAC piktogram
export type ImageInput =
  | { type: 'upload'; base64: string; contentType: 'image/jpeg' | 'image/png' }
  | { type: 'arasaac'; id: number };

export interface AudioInput {
  base64: string;
  contentType: 'audio/webm' | 'audio/mp4';
}

export interface CreateCardRequest {
  categoryId: string;
  label: string;
  speakText?: string;
  order: number;
  image: ImageInput;
  audio?: AudioInput | null;
}
export type UpdateCardRequest = Partial<CreateCardRequest>;

export interface CreateCategoryRequest {
  name: string;
  order: number;
  image: ImageInput;
}
export type UpdateCategoryRequest = Partial<CreateCategoryRequest>;

export interface AddMemberRequest {
  email: string;
  role: Role;
}

export interface ArasaacResult {
  id: number;
  imageUrl: string;
}

export interface ApiError {
  error: string;
}

export interface HealthResponse {
  status: 'ok';
}
