import { useState } from "react";
import { KeyRound, ShieldCheck, X } from "lucide-react";
import { ProviderMode, RuntimeOverride } from "../../shared/types";

interface Props {
  serverDefaultMode: ProviderMode;
  override: RuntimeOverride;
  onSave: (override: RuntimeOverride) => void;
  onClose: () => void;
}

export function SettingsModal({ serverDefaultMode, override, onSave, onClose }: Props) {
  const [provider, setProvider] = useState<ProviderMode>(
    override.provider ?? serverDefaultMode
  );
  const [apiKey, setApiKey] = useState(override.apiKey ?? "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      provider,
      apiKey: provider === "demo" ? undefined : apiKey.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <KeyRound size={18} /> AI Engine & API Settings
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              Runs out-of-the-box in Offline Smart Demo mode, or upgrade anytime with Gemini / OpenAI / Groq.
            </p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="field-group">
            <label>Inference Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderMode)}
            >
              <option value="demo">Offline Smart Demo Engine (Zero API Key)</option>
              <option value="gemini">Google Gemini (gemini-4-hydrogen)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
              <option value="groq">Groq (llama-3.3-70b-versatile)</option>
            </select>
          </div>

          {provider !== "demo" && (
            <div className="field-group">
              <label>API Key (held in memory only — never written to disk)</label>
              <input
                type="password"
                placeholder={`Paste ${provider.toUpperCase()} API key or leave blank to use .env`}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: "var(--text-muted)",
              marginBottom: 16,
            }}
          >
            <ShieldCheck size={15} color="var(--emerald)" />
            Server `.env` default detected: <strong>{serverDefaultMode.toUpperCase()}</strong>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Apply Engine Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
