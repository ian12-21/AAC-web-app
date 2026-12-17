import type { Card, Category } from './types/api.js';

// Iz dokumenta baze izaberi samo ono što ide frontendu (bez internih putanja)
export const toCategory = (id: string, doc: Omit<Category, 'id'>): Category => ({
  id,
  name: doc.name,
  imageUrl: doc.imageUrl,
  order: doc.order,
});

export const toCard = (id: string, doc: Omit<Card, 'id'>): Card => ({
  id,
  categoryId: doc.categoryId,
  label: doc.label,
  speakText: doc.speakText,
  imageUrl: doc.imageUrl,
  audioUrl: doc.audioUrl,
  order: doc.order,
});
