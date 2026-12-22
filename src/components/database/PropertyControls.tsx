import React, { useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  ExternalLink,
  Paperclip,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomPropertyDef,
  FileAttachment,
  PropertyValue,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import {
  evaluateRollup,
  getTargetRecordOptions,
  stringifyPropertyValue,
  type WorkspaceDataset,
} from '../../utils/notionEngine';

interface PropertyDisplayProps {
  prop: CustomPropertyDef;
  value: PropertyValue | undefined;
  record: Record<string, unknown>;
  dataset: WorkspaceDataset;
  t: Translations;
}

export const PropertyDisplay: React.FC<PropertyDisplayProps> = ({
  prop,
  value,
  record,
  dataset,
  t,
}) => {
  if (prop.type === 'rollup') {
    const computed = evaluateRollup(record, prop, dataset);
    return (
      <span className="font-mono-tabular text-xs text-neutral-700 dark:text-neutral-300">
        {computed === '' ? '—' : String(computed)}
      </span>
    );
  }

  if (prop.type === 'checkbox') {
    const checked = Boolean(value);
    return (
      <span className="inline-flex items-center text-neutral-500 dark:text-neutral-300">
        {checked ? (
          <CheckSquare className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
        ) : (
          <Square className="w-3.5 h-3.5 text-neutral-400" />
        )}
      </span>
    );
  }

  if (prop.type === 'url' && typeof value === 'string' && value) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-1 text-xs font-mono-tabular text-amber-800 dark:text-amber-400 hover:underline max-w-[180px] truncate"
      >
        <span className="truncate">{value.replace(/^https?:\/\//, '')}</span>
        <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
    );
  }

  if (prop.type === 'files') {
    const files = Array.isArray(value) ? (value as FileAttachment[]) : [];
    if (files.length === 0) return <span className="text-neutral-400">—</span>;
    return (
      <span className="inline-flex items-center gap-1 text-xs text-neutral-700 dark:text-neutral-300">
        <Paperclip className="w-3 h-3 text-neutral-400" />
        <span className="font-mono-tabular">{files.length}</span>
      </span>
    );
  }

  const text = stringifyPropertyValue(value, prop, dataset);
  if (!text) return <span className="text-neutral-400">—</span>;

  return (
    <span
      className={`text-xs text-neutral-700 dark:text-neutral-300 ${
        prop.type === 'number' || prop.type === 'date' ? 'font-mono-tabular' : ''
      }`}
    >
      {text}
    </span>
  );
};

interface PropertyEditorProps {
  prop: CustomPropertyDef;
  value: PropertyValue | undefined;
  record: Record<string, unknown>;
  dataset: WorkspaceDataset;
  onChange: (nextVal: PropertyValue) => void;
  t: Translations;
}

export const PropertyEditor: React.FC<PropertyEditorProps> = ({
  prop,
  value,
  record,
  dataset,
  onChange,
  t,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileUrlName, setFileUrlName] = useState('');
  const [fileUrlHref, setFileUrlHref] = useState('');

  if (prop.type === 'rollup') {
    const computed = evaluateRollup(record, prop, dataset);
    return (
      <div className="px-2.5 py-1.5 rounded-md border border-dashed border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222]/70 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300">
        {computed === '' ? '—' : String(computed)}
      </div>
    );
  }

  if (prop.type === 'checkbox') {
    const checked = Boolean(value);
    return (
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-800 dark:text-neutral-200 w-fit"
      >
        {checked ? (
          <CheckSquare className="w-4 h-4 text-amber-700 dark:text-amber-400" />
        ) : (
          <Square className="w-4 h-4 text-neutral-400" />
        )}
        <span>{checked ? t.notion.operators.is_true : t.notion.operators.is_false}</span>
      </button>
    );
  }

  if (prop.type === 'number') {
    return (
      <input
        type="number"
        value={typeof value === 'number' ? value : value ? Number(value) || '' : ''}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
      />
    );
  }

  if (prop.type === 'date') {
    return (
      <input
        type="date"
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
      />
    );
  }

  if (prop.type === 'url') {
    const str = typeof value === 'string' ? value : '';
    return (
      <div className="flex items-center gap-1.5">
        <input
          type="url"
          value={str}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          className="flex-1 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
        />
        {str && (
          <a
            href={str}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    );
  }

  if (prop.type === 'select' || prop.type === 'status') {
    const opts = prop.options?.length ? prop.options : [];
    return (
      <select
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
      >
        <option value="">{t.common.none}</option>
        {opts.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  if (prop.type === 'multi_select') {
    const selected = Array.isArray(value) ? (value as string[]) : [];
    const opts = prop.options?.length ? prop.options : [];
    const toggle = (opt: string) => {
      if (selected.includes(opt)) {
        onChange(selected.filter((x) => x !== opt));
      } else {
        onChange([...selected, opt]);
      }
    };
    return (
      <div className="flex flex-wrap gap-1.5">
        {opts.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                active
                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 font-medium'
                  : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {opt}
            </button>
          );
        })}
        {opts.length === 0 && (
          <span className="text-xs text-neutral-400">{t.common.none}</span>
        )}
      </div>
    );
  }

  if (prop.type === 'relation') {
    const targetDb = prop.relationTargetDb || 'episodes';
    const options = getTargetRecordOptions(targetDb, dataset);
    const selected = Array.isArray(value) ? (value as string[]) : [];

    const addRelation = (id: string) => {
      if (!id || selected.includes(id)) return;
      onChange([...selected, id]);
    };

    return (
      <div className="space-y-1.5">
        <select
          value=""
          onChange={(e) => addRelation(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none"
        >
          <option value="">{t.notion.selectRecords}</option>
          {options
            .filter((o) => !selected.includes(o.id))
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
        </select>

        {selected.length > 0 && (
          <div className="space-y-1">
            {selected.map((id) => {
              const found = options.find((o) => o.id === id);
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs"
                >
                  <span className="truncate text-neutral-800 dark:text-neutral-200">
                    {found?.title ?? id}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange(selected.filter((x) => x !== id))}
                    className="text-neutral-400 hover:text-red-500 shrink-0"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (prop.type === 'files') {
    const files = Array.isArray(value) ? (value as FileAttachment[]) : [];

    const handleUpload = (file?: File) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const kb = Math.max(1, Math.round(file.size / 1024));
          const next: FileAttachment = {
            id: createId('file'),
            name: file.name,
            url: reader.result,
            sizeLabel: `${kb} KB`,
          };
          onChange([...files, next]);
        }
      };
      reader.readAsDataURL(file);
    };

    const handleAddUrl = () => {
      if (!fileUrlHref.trim()) return;
      const next: FileAttachment = {
        id: createId('file'),
        name: fileUrlName.trim() || fileUrlHref.trim(),
        url: fileUrlHref.trim(),
      };
      onChange([...files, next]);
      setFileUrlName('');
      setFileUrlHref('');
    };

    return (
      <div className="space-y-2">
        {files.length > 0 && (
          <div className="space-y-1">
            {files.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs"
              >
                <a
                  href={f.url}
                  download={f.url.startsWith('data:') ? f.name : undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 hover:underline truncate"
                >
                  <Paperclip className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span className="truncate">{f.name}</span>
                  {f.sizeLabel && (
                    <span className="text-[10px] font-mono-tabular text-neutral-400">
                      {f.sizeLabel}
                    </span>
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => onChange(files.filter((x) => x.id !== f.id))}
                  className="text-neutral-400 hover:text-red-500 shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            onChange={(e) => handleUpload(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Upload className="w-3 h-3" />
            <span>{t.notion.uploadFile}</span>
          </button>

          <input
            type="text"
            value={fileUrlName}
            onChange={(e) => setFileUrlName(e.target.value)}
            placeholder={t.notion.fileNamePlaceholder}
            className="w-24 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-[11px] focus:outline-none"
          />
          <input
            type="url"
            value={fileUrlHref}
            onChange={(e) => setFileUrlHref(e.target.value)}
            placeholder="https://..."
            className="flex-1 min-w-[110px] px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-[11px] font-mono-tabular focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="p-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-neutral-600 hover:text-neutral-900 dark:text-neutral-300"
            title={t.notion.addFileUrl}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <input
      type="text"
      value={typeof value === 'string' ? value : value ? String(value) : ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
    />
  );
};
