import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { PlaylistRecord } from '../types.ts';

interface CreatePlaylistModalProps {
  open: boolean;
  editingPlaylist?: PlaylistRecord | null;
  onClose: () => void;
  onSubmit: (name: string, description: string, accentTone: string) => Promise<void> | void;
}

const TONES = ['#22C5A6', '#C8A464', '#6E8BA3', '#8E84B8', '#D16C5A', '#7FA67C'];

export function CreatePlaylistModal({
  open,
  editingPlaylist,
  onClose,
  onSubmit,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accentTone, setAccentTone] = useState(TONES[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingPlaylist?.name || '');
      setDescription(editingPlaylist?.description || '');
      setAccentTone(editingPlaylist?.accentTone || TONES[0]);
      setSaving(false);
    }
  }, [open, editingPlaylist]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSubmit(trimmed.slice(0, 80), description.trim().slice(0, 240), accentTone);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-white/10 bg-[#14171D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="playlist-modal-title" className="text-lg font-semibold text-white">
            {editingPlaylist ? 'Edit playlist' : 'Create playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#A1A9B8] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="pl-name" className="block text-xs font-medium text-[#A1A9B8]">
              Name
            </label>
            <input
              id="pl-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late night focus"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-[#707988] focus:border-[#22C5A6] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pl-desc" className="block text-xs font-medium text-[#A1A9B8]">
              Description (optional)
            </label>
            <textarea
              id="pl-desc"
              rows={2}
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ambient cuts, essays, and quiet instrumentals."
              className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-[#707988] focus:border-[#22C5A6] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#A1A9B8]">Cover accent</span>
            <div className="mt-2 flex items-center gap-2.5">
              {TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setAccentTone(tone)}
                  aria-label={`Select accent color ${tone}`}
                  aria-pressed={accentTone === tone}
                  className={`h-7 w-7 rounded-md transition-transform ${
                    accentTone === tone ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#14171D]' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: tone }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || saving}
              className="rounded-lg bg-[#22C5A6] px-4 py-2 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingPlaylist ? 'Save changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
