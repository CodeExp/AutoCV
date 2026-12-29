import { useState } from 'react';

/** Reads a picture, reduced to what a web page needs, as a data URL. */
async function readImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}

export function ImageField({ label, alt, value, onChange }: {
  label: string; alt: string; value: string; onChange: (value: string) => void;
}) {
  const [error, setError] = useState('');
  return (
    <div className="field wide">
      <label>
        {label}
        <input
          type="file"
          accept="image/*"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            try {
              onChange(await readImage(file));
              setError('');
            } catch {
              setError("Cette image n'a pas pu être lue. Essayez un fichier JPEG ou PNG.");
            }
          }}
        />
      </label>
      {error && <p className="hint error" role="alert">{error}</p>}
      {value && (
        <div className="thumbnail">
          <img src={value} alt={alt} />
          <button type="button" onClick={() => onChange('')}>Retirer l'image</button>
        </div>
      )}
    </div>
  );
}
