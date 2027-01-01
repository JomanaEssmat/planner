// Saves a text file through the iPhone's share window, and lets you choose one to open.

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function shareFile(name: string, text: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) await file.delete();
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

// The text of the chosen file, or null when the window was closed without choosing.
export async function chooseFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain'] });
  return picked.canceled ? null : picked.result.text();
}
