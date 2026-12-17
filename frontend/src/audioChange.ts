// Što se u formi kartice dogodilo sa snimkom, i što zato poslati backendu
import type { AudioInput } from '@shared/api';
import { toAudioInput } from './recorder';

export type AudioState = { kind: 'keep' } | { kind: 'new'; blob: Blob } | { kind: 'remove' };

// keep: polje se ne šalje, pa backend snimku ne dira; remove: null briše snimku
export async function audioChange(state: AudioState): Promise<{ audio?: AudioInput | null }> {
  if (state.kind === 'keep') return {};
  if (state.kind === 'remove') return { audio: null };
  return { audio: await toAudioInput(state.blob) };
}
