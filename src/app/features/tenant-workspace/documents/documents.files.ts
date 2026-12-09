import { DOCUMENT_MIMES, MAX_FILES, MAX_FILE_SIZE, type DocumentFile } from './documents.model';
export async function readDocumentFiles(
  files: readonly File[],
  existing: number,
): Promise<readonly DocumentFile[]> {
  if (existing + files.length > MAX_FILES)
    throw new Error('Ajoutez au plus cinq fichiers par version.');
  const result: DocumentFile[] = [];
  for (const file of files) {
    const mime = file.type || (file.name.toLowerCase().endsWith('.csv') ? 'text/csv' : '');
    if (
      !(DOCUMENT_MIMES as readonly string[]).includes(mime) ||
      file.size > MAX_FILE_SIZE ||
      !file.size
    )
      throw new Error('Choisissez un fichier PDF, PNG, JPEG, CSV ou texte de 2 Mo maximum.');
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
      reader.onload = () => resolve(String(reader.result).replace(/^data:[^;]*;/, `data:${mime};`));
      reader.readAsDataURL(file);
    });
    result.push({ name: file.name, size: file.size, mime, dataUrl });
  }
  return result;
}
export function dataUrlBlob(file: DocumentFile): Blob {
  const bytes = Uint8Array.from(atob(file.dataUrl.split(',')[1] ?? ''), (char) =>
    char.charCodeAt(0),
  );
  return new Blob([bytes], { type: file.mime });
}
