import React, { useRef } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Heading1,
  Heading2,
  Heading3,
  AlignLeft,
  List,
  ListOrdered,
  Quote,
  AlertCircle,
  CheckSquare,
  Square,
  Clock,
  Link2,
  ExternalLink,
  Image as ImageIcon,
  Upload,
  Table2,
  Minus,
} from 'lucide-react';
import type { BlockType, DocBlock } from '../../types/workspace';
import { createId } from '../../db/database';
import type { Translations } from '../../i18n/translations';
import { extractBlocksText } from '../../utils/notionEngine';

interface BlockEditorProps {
  blocks: DocBlock[];
  onChange: (nextBlocks: DocBlock[]) => void;
  t: Translations;
  showWordStats?: boolean;
}

function autoResize(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

export const BlockEditor: React.FC<BlockEditorProps> = ({
  blocks,
  onChange,
  t,
  showWordStats = true,
}) => {
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const addBlock = (type: BlockType) => {
    const newBlock: DocBlock = {
      id: createId('blk'),
      type,
      content: '',
      ...(type === 'heading' ? { meta: '2' } : {}),
      ...(type === 'checklist' ? { checked: false } : {}),
      ...(type === 'timestamp' ? { meta: '00:00' } : {}),
      ...(type === 'bullet_list' || type === 'numbered_list' ? { items: [''] } : {}),
      ...(type === 'link' ? { meta: '' } : {}),
      ...(type === 'image' ? { imageUrl: '', imageCaption: '' } : {}),
      ...(type === 'table'
        ? {
            tableData: {
              headers: ['Column 1', 'Column 2', 'Column 3'],
              rows: [
                ['', '', ''],
                ['', '', ''],
              ],
            },
          }
        : {}),
    };
    onChange([...blocks, newBlock]);
  };

  const updateBlock = (id: string, patch: Partial<DocBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  const removeBlock = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
  };

  const handleImageFileUpload = (blockId: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateBlock(blockId, {
          imageUrl: reader.result,
          imageCaption: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const plainText = extractBlocksText(blocks);
  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  const estMinutes = Math.max(1, Math.round(wordCount / 135));

  const blockButtons: Array<{ type: BlockType; label: string; icon: React.ReactNode }> = [
    { type: 'heading', label: t.editor.blocks.heading, icon: <Heading2 className="w-3.5 h-3.5" /> },
    { type: 'paragraph', label: t.editor.blocks.paragraph, icon: <AlignLeft className="w-3.5 h-3.5" /> },
    { type: 'bullet_list', label: t.editor.blocks.bullet_list, icon: <List className="w-3.5 h-3.5" /> },
    { type: 'numbered_list', label: t.editor.blocks.numbered_list, icon: <ListOrdered className="w-3.5 h-3.5" /> },
    { type: 'checklist', label: t.editor.blocks.checklist, icon: <CheckSquare className="w-3.5 h-3.5" /> },
    { type: 'quote', label: t.editor.blocks.quote, icon: <Quote className="w-3.5 h-3.5" /> },
    { type: 'callout', label: t.editor.blocks.callout, icon: <AlertCircle className="w-3.5 h-3.5" /> },
    { type: 'timestamp', label: t.editor.blocks.timestamp, icon: <Clock className="w-3.5 h-3.5" /> },
    { type: 'link', label: t.editor.blocks.link, icon: <Link2 className="w-3.5 h-3.5" /> },
    { type: 'image', label: t.editor.blocks.image, icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { type: 'table', label: t.editor.blocks.table, icon: <Table2 className="w-3.5 h-3.5" /> },
    { type: 'divider', label: t.editor.blocks.divider, icon: <Minus className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-3">
      {showWordStats && (
        <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums pb-2 border-b border-neutral-200/70 dark:border-neutral-800">
          <span>
            {wordCount.toLocaleString()} {t.common.words}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            ~{wordCount === 0 ? 0 : estMinutes} {t.common.minutesShort} {t.common.estReadTime}
          </span>
        </div>
      )}

      <div className="space-y-2">
        {blocks.map((block, index) => {
          const headingLevel = block.meta === '1' || block.meta === '3' ? block.meta : '2';

          return (
            <div
              key={block.id}
              className="group relative flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-neutral-50/80 dark:hover:bg-neutral-800/35 transition-colors"
            >
              <div className="flex-1 min-w-0">
                {block.type === 'heading' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextLvl =
                          headingLevel === '1' ? '2' : headingLevel === '2' ? '3' : '1';
                        updateBlock(block.id, { meta: nextLvl });
                      }}
                      title={t.editor.headingLevel}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 shrink-0"
                    >
                      {headingLevel === '1' ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Heading1 className="w-3 h-3" />
                        </span>
                      ) : headingLevel === '3' ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Heading3 className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5">
                          <Heading2 className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      placeholder={t.editor.placeholders.heading}
                      className={`w-full bg-transparent font-semibold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none py-0.5 ${
                        headingLevel === '1'
                          ? 'text-2xl'
                          : headingLevel === '3'
                            ? 'text-base'
                            : 'text-lg'
                      }`}
                    />
                  </div>
                )}

                {block.type === 'paragraph' && (
                  <textarea
                    rows={1}
                    ref={(el) => autoResize(el)}
                    value={block.content}
                    onChange={(e) => {
                      autoResize(e.target);
                      updateBlock(block.id, { content: e.target.value });
                    }}
                    placeholder={t.editor.placeholders.paragraph}
                    className="w-full bg-transparent text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none resize-none overflow-hidden py-0.5"
                  />
                )}

                {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                  <div className="space-y-1.5 py-0.5">
                    {(block.items?.length ? block.items : ['']).map((itemText, itemIdx) => (
                      <div key={itemIdx} className="flex items-center gap-2">
                        <span className="w-5 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 text-end shrink-0">
                          {block.type === 'numbered_list' ? `${itemIdx + 1}.` : '•'}
                        </span>
                        <input
                          type="text"
                          value={itemText}
                          onChange={(e) => {
                            const next = [...(block.items?.length ? block.items : [''])];
                            next[itemIdx] = e.target.value;
                            updateBlock(block.id, { items: next });
                          }}
                          onKeyDown={(e) => {
                            const curr = block.items?.length ? block.items : [''];
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const next = [...curr];
                              next.splice(itemIdx + 1, 0, '');
                              updateBlock(block.id, { items: next });
                            } else if (e.key === 'Backspace' && itemText === '' && curr.length > 1) {
                              e.preventDefault();
                              const next = curr.filter((_, i) => i !== itemIdx);
                              updateBlock(block.id, { items: next });
                            }
                          }}
                          placeholder={t.editor.placeholders.listItem}
                          className="flex-1 bg-transparent text-[15px] text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none"
                        />
                        {(block.items?.length ?? 0) > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = (block.items ?? []).filter((_, i) => i !== itemIdx);
                              updateBlock(block.id, { items: next });
                            }}
                            className="p-0.5 text-neutral-400 hover:text-red-500 opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(block.id, {
                          items: [...(block.items?.length ? block.items : ['']), ''],
                        })
                      }
                      className="ms-7 text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t.editor.addItem}</span>
                    </button>
                  </div>
                )}

                {block.type === 'quote' && (
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-neutral-50 dark:bg-neutral-800/40 px-3.5 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <Quote className="w-4 h-4 text-neutral-400 mt-1 shrink-0" />
                      <textarea
                        rows={1}
                        ref={(el) => autoResize(el)}
                        value={block.content}
                        onChange={(e) => {
                          autoResize(e.target);
                          updateBlock(block.id, { content: e.target.value });
                        }}
                        placeholder={t.editor.placeholders.quote}
                        className="w-full bg-transparent font-serif-editorial italic text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none resize-none overflow-hidden"
                      />
                    </div>
                  </div>
                )}

                {block.type === 'callout' && (
                  <div className="rounded-lg border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
                      <textarea
                        rows={1}
                        ref={(el) => autoResize(el)}
                        value={block.content}
                        onChange={(e) => {
                          autoResize(e.target);
                          updateBlock(block.id, { content: e.target.value });
                        }}
                        placeholder={t.editor.placeholders.callout}
                        className="w-full bg-transparent text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none resize-none overflow-hidden"
                      />
                    </div>
                  </div>
                )}

                {block.type === 'checklist' && (
                  <div className="flex items-start gap-2.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => updateBlock(block.id, { checked: !block.checked })}
                      className="mt-0.5 text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 shrink-0"
                      aria-label="Toggle checklist item"
                    >
                      {block.checked ? (
                        <CheckSquare className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      placeholder={t.editor.placeholders.checklist}
                      className={`w-full bg-transparent text-[15px] focus:outline-none ${
                        block.checked
                          ? 'line-through text-neutral-400 dark:text-neutral-500'
                          : 'text-neutral-800 dark:text-neutral-200'
                      }`}
                    />
                  </div>
                )}

                {block.type === 'timestamp' && (
                  <div className="flex items-center gap-2.5 py-1">
                    <input
                      type="text"
                      value={block.meta ?? '00:00'}
                      onChange={(e) => updateBlock(block.id, { meta: e.target.value })}
                      placeholder={t.editor.placeholders.timecode}
                      className="w-16 shrink-0 font-mono-tabular text-xs font-medium px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-center focus:outline-none focus:border-neutral-400"
                    />
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      placeholder={t.editor.placeholders.timestamp}
                      className="w-full bg-transparent text-sm font-medium text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                    />
                  </div>
                )}

                {block.type === 'link' && (
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-neutral-50/70 dark:bg-neutral-800/40 p-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
                    <Link2 className="w-4 h-4 text-neutral-400 shrink-0 hidden sm:block" />
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      placeholder={t.editor.linkTitle}
                      className="sm:w-48 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={block.meta ?? ''}
                      onChange={(e) => updateBlock(block.id, { meta: e.target.value })}
                      placeholder={t.editor.linkUrl}
                      className="flex-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 focus:outline-none"
                    />
                    {block.meta && (
                      <a
                        href={block.meta}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] text-xs text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t.editor.openLink}</span>
                      </a>
                    )}
                  </div>
                )}

                {block.type === 'image' && (
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-neutral-50/50 dark:bg-neutral-800/30 p-3 space-y-2.5">
                    {block.imageUrl ? (
                      <div className="relative rounded-md overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
                        <img
                          src={block.imageUrl}
                          alt={block.imageCaption || 'Embedded visual'}
                          referrerPolicy="no-referrer"
                          className="max-h-72 w-full object-contain mx-auto"
                        />
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={(el) => {
                          fileInputRefs.current[block.id] = el;
                        }}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileUpload(block.id, e.target.files?.[0])}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[block.id]?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{t.editor.uploadImage}</span>
                      </button>

                      <input
                        type="url"
                        value={block.imageUrl?.startsWith('data:') ? '' : block.imageUrl ?? ''}
                        onChange={(e) => updateBlock(block.id, { imageUrl: e.target.value })}
                        placeholder={t.editor.imageUrl}
                        className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] text-xs font-mono-tabular text-neutral-800 dark:text-neutral-200 focus:outline-none"
                      />
                    </div>

                    <input
                      type="text"
                      value={block.imageCaption ?? ''}
                      onChange={(e) => updateBlock(block.id, { imageCaption: e.target.value })}
                      placeholder={t.editor.imageCaption}
                      className="w-full bg-transparent text-xs text-neutral-500 dark:text-neutral-400 placeholder:text-neutral-400 focus:outline-none"
                    />
                  </div>
                )}

                {block.type === 'table' && block.tableData && (
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700/80 overflow-hidden bg-white dark:bg-[#1e1e1e]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-start border-collapse text-xs">
                        <thead>
                          <tr className="bg-neutral-50 dark:bg-[#252525] border-b border-neutral-200 dark:border-neutral-700">
                            {block.tableData.headers.map((hdr, colIdx) => (
                              <th
                                key={colIdx}
                                className="p-1.5 border-e border-neutral-200 dark:border-neutral-700 last:border-e-0 min-w-[110px]"
                              >
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={hdr}
                                    onChange={(e) => {
                                      const nextHeaders = [...block.tableData!.headers];
                                      nextHeaders[colIdx] = e.target.value;
                                      updateBlock(block.id, {
                                        tableData: {
                                          ...block.tableData!,
                                          headers: nextHeaders,
                                        },
                                      });
                                    }}
                                    className="w-full bg-transparent font-semibold text-neutral-800 dark:text-neutral-100 focus:outline-none"
                                  />
                                  {block.tableData!.headers.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextHeaders = block.tableData!.headers.filter(
                                          (_, i) => i !== colIdx
                                        );
                                        const nextRows = block.tableData!.rows.map((r) =>
                                          r.filter((_, i) => i !== colIdx)
                                        );
                                        updateBlock(block.id, {
                                          tableData: { headers: nextHeaders, rows: nextRows },
                                        });
                                      }}
                                      className="text-neutral-400 hover:text-red-500 opacity-0 group-hover:opacity-100 shrink-0"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700/70">
                          {block.tableData.rows.map((row, rowIdx) => (
                            <tr key={rowIdx}>
                              {row.map((cell, colIdx) => (
                                <td
                                  key={colIdx}
                                  className="p-1.5 border-e border-neutral-200 dark:border-neutral-700/70 last:border-e-0"
                                >
                                  <input
                                    type="text"
                                    value={cell}
                                    onChange={(e) => {
                                      const nextRows = block.tableData!.rows.map((r, rI) =>
                                        rI === rowIdx
                                          ? r.map((c, cI) => (cI === colIdx ? e.target.value : c))
                                          : r
                                      );
                                      updateBlock(block.id, {
                                        tableData: { ...block.tableData!, rows: nextRows },
                                      });
                                    }}
                                    className="w-full bg-transparent text-neutral-700 dark:text-neutral-200 focus:outline-none"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center gap-3 px-2.5 py-1.5 bg-neutral-50/70 dark:bg-[#222222] border-t border-neutral-200 dark:border-neutral-700 text-[11px] text-neutral-600 dark:text-neutral-300">
                      <button
                        type="button"
                        onClick={() => {
                          const cols = block.tableData!.headers.length;
                          updateBlock(block.id, {
                            tableData: {
                              ...block.tableData!,
                              rows: [...block.tableData!.rows, Array(cols).fill('')],
                            },
                          });
                        }}
                        className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t.editor.addRow}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextNum = block.tableData!.headers.length + 1;
                          updateBlock(block.id, {
                            tableData: {
                              headers: [...block.tableData!.headers, `Column ${nextNum}`],
                              rows: block.tableData!.rows.map((r) => [...r, '']),
                            },
                          });
                        }}
                        className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t.editor.addCol}</span>
                      </button>
                      {block.tableData.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, {
                              tableData: {
                                ...block.tableData!,
                                rows: block.tableData!.rows.slice(0, -1),
                              },
                            })
                          }
                          className="ms-auto text-neutral-400 hover:text-red-500"
                        >
                          - {t.editor.removeRow}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {block.type === 'divider' && (
                  <div className="py-2.5">
                    <hr className="border-neutral-200 dark:border-neutral-800" />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => moveBlock(index, -1)}
                  disabled={index === 0}
                  title={t.editor.moveUp}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60 disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBlock(index, 1)}
                  disabled={index === blocks.length - 1}
                  title={t.editor.moveDown}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60 disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  title={t.editor.deleteBlock}
                  className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Block Toolbar */}
      <div className="pt-2 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 me-1">
          <Plus className="w-3.5 h-3.5" />
          {t.editor.addBlock}:
        </span>
        {blockButtons.map((btn) => (
          <button
            key={btn.type}
            type="button"
            onClick={() => addBlock(btn.type)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#222222] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
