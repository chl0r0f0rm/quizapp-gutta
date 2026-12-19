// Vertens egne lydfiler: sangene ligger i hovedmappen, laglydene i team_sounds.
import path from 'node:path';
import { readdirSync } from 'node:fs';

export const LYDTYPER = { '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac' };
export const lydtype = (fil) => LYDTYPER[path.extname(fil).toLowerCase()];

export function lydfiler(mappe) {
  try {
    return readdirSync(mappe).filter(lydtype).sort();
  } catch {
    return []; // mappen finnes ikke
  }
}
