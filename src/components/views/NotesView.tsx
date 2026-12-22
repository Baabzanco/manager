import React, { useMemo, useState } from 'react';
import { Plus, Pin, Trash2, FileText, Image as ImageIcon } from 'lucide-react';
import type { CoverId, WorkspaceNote } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId } from '../../db/database';
import { BlockEditor } from '../editor/BlockEditor';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface NotesViewProps {
  notes: WorkspaceNote[];
  selectedNoteId: string | null;
  onSelectNote: (id: string | null) => void;
  t: Translations;
  onSaveNote: (note: WorkspaceNote) => void;
  onDeleteNote: (id: string) => void;
}

const COVERS: CoverId[] = ['none', 'library', 'atlas', 'relief', 'parchment', 'slate'];

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  selectedNoteId,
  onSelectNote,
  t,
  onSaveNote,
  onDeleteNote,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedNotes = useMemo(
    () =>
      [...notes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }),
    [notes]
  );

  const activeNote =
    sortedNotes.find((n) => n.id === selectedNoteId) ?? sortedNotes[0] ?? null;

  const handleCreateNote = () => {
    const now = Date.now();
    const newNote: WorkspaceNote = {
      id: createId('note'),
      title: '',
      category: '',
      coverId: 'none',
      pinned: false,
      blocks: [
        {
          id: createId('blk'),
          type: 'paragraph',
          content: '',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    onSaveNote(newNote);
    onSelectNote(newNote.id);
  };

  const patchActive = (patch: Partial<WorkspaceNote>) => {
    if (!activeNote) return;
    onSaveNote({
      ...activeNote,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.notes.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.notes.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.notes.newNote}</span>
        </button>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
          {sortedNotes.length === 0 ? (
            <div className="p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.notes.emptyState}
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a]">
              {sortedNotes.map((note) => {
                const isSelected = activeNote?.id === note.id;
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNote(note.id)}
                      className={`w-full p-3.5 text-start transition-colors flex items-start justify-between gap-2 ${
                        isSelected
                          ? 'bg-neutral-100 dark:bg-[#2a2a2a]'
                          : 'hover:bg-neutral-50 dark:hover:bg-[#242424]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {note.title || t.common.untitled}
                        </div>
                        <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                          <span>{note.category || t.nav.notes}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {new Date(note.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {note.pinned && (
                        <Pin className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Page Editor */}
        <div className="lg:col-span-8 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden min-h-[480px]">
          {!activeNote ? (
            <div className="h-[480px] flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
              <FileText className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
              <p>{t.notes.selectOrCreate}</p>
            </div>
          ) : (
            <div>
              {activeNote.coverId !== 'none' && (
                <div
                  className={`relative h-32 w-full overflow-hidden ${
                    COVER_ASSETS[activeNote.coverId]?.gradient
                  }`}
                >
                  {COVER_ASSETS[activeNote.coverId]?.image && (
                    <img
                      src={COVER_ASSETS[activeNote.coverId].image}
                      alt={activeNote.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              )}

              <div className="p-5 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/70 dark:border-[#2a2a2a]">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-neutral-400" />
                    <select
                      value={activeNote.coverId}
                      onChange={(e) => patchActive({ coverId: e.target.value as CoverId })}
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
                    >
                      {COVERS.map((c) => (
                        <option key={c} value={c}>
                          {t.episodes.covers[c]}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={activeNote.category}
                      onChange={(e) => patchActive({ category: e.target.value })}
                      placeholder={t.notes.categoryPlaceholder}
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none w-40"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => patchActive({ pinned: !activeNote.pinned })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        activeNote.pinned
                          ? 'bg-amber-100/80 text-amber-900 dark:bg-amber-900/30 dark:text-amber-300'
                          : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{activeNote.pinned ? t.common.unpin : t.common.pin}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeNote.id)}
                      className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => patchActive({ title: e.target.value })}
                  placeholder={t.common.untitled}
                  className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />

                <BlockEditor
                  blocks={activeNote.blocks}
                  onChange={(nextBlocks) => patchActive({ blocks: nextBlocks })}
                  t={t}
                  showWordStats={false}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (confirmDeleteId) {
            onDeleteNote(confirmDeleteId);
            if (selectedNoteId === confirmDeleteId) onSelectNote(null);
          }
          setConfirmDeleteId(null);
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
