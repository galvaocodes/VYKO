import { useState } from "react";
import { Camera, X } from "lucide-react";
import { readPhoto } from "./wellness";

export default function PhotoField({ photo, onChange, label }: { photo: string; onChange: (photo: string) => void; label: string }) {
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  return (
    <div className="well-photo">
      {photo && <img src={photo} alt={label} />}
      <label className="btn btn-ghost">
        <Camera size={17} aria-hidden="true" /> {reading ? "Processando foto…" : photo ? "Trocar foto" : label}
        <input className="well-file" type="file" accept="image/*" capture="environment" disabled={reading} onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          setReading(true);
          setError("");
          try {
            onChange(await readPhoto(file));
          } catch {
            setError("Não foi possível abrir a foto. Tente uma imagem em JPEG ou PNG.");
          } finally {
            setReading(false);
          }
        }} />
      </label>
      {photo && <button type="button" className="icon-btn" aria-label="Remover foto" onClick={() => onChange("")}><X size={17} /></button>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
