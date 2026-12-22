import React, { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import type {
  Channel,
  ChannelCurrency,
  CoverId,
  Language,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId } from '../../db/database';
import { ChannelAvatar } from './ChannelAvatar';

interface ChannelEditorModalProps {
  open: boolean;
  initialChannel: Channel | null; // null => creating new channel
  t: Translations;
  onSave: (channel: Channel, isNew: boolean) => void;
  onClose: () => void;
}

const CURRENCIES: ChannelCurrency[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'AED', 'IRR'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const COVER_PRESETS: CoverId[] = ['library', 'atlas', 'relief', 'slate', 'parchment'];
const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Tehran',
  'Asia/Dubai',
  'Asia/Tokyo',
];

export const ChannelEditorModal: React.FC<ChannelEditorModalProps> = ({
  open,
  initialChannel,
  t,
  onSave,
  onClose,
}) => {
  const isNew = !initialChannel;
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('slate');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [country, setCountry] = useState('');
  const [niche, setNiche] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [contentStyle, setContentStyle] = useState('');
  const [toneOfVoice, setToneOfVoice] = useState('');
  const [url, setUrl] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [currency, setCurrency] = useState<ChannelCurrency>('USD');
  const [cadence, setCadence] = useState('1 video / week');
  const [publishDays, setPublishDays] = useState<string[]>(['Fri']);
  const [publishTime, setPublishTime] = useState('17:00');
  const [scheduleNotes, setScheduleNotes] = useState('');
  const [contentStrategy, setContentStrategy] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialChannel) {
      setName(initialChannel.name);
      setCreatorName(initialChannel.creatorName);
      setLogo(initialChannel.logo ?? '');
      setBanner(initialChannel.banner ?? 'slate');
      setDescription(initialChannel.description);
      setLanguage(initialChannel.language);
      setCountry(initialChannel.country);
      setNiche(initialChannel.niche);
      setTargetAudience(initialChannel.targetAudience ?? '');
      setContentStyle(initialChannel.contentStyle ?? '');
      setToneOfVoice(initialChannel.toneOfVoice ?? '');
      setUrl(initialChannel.url);
      setTimezone(initialChannel.timezone || 'UTC');
      setCurrency(initialChannel.currency || 'USD');
      setCadence(initialChannel.publishingSchedule?.cadence ?? '');
      setPublishDays(initialChannel.publishingSchedule?.publishDays ?? []);
      setPublishTime(initialChannel.publishingSchedule?.publishTime ?? '17:00');
      setScheduleNotes(initialChannel.publishingSchedule?.notes ?? '');
      setContentStrategy(initialChannel.contentStrategy ?? '');
    } else {
      setName('');
      setCreatorName('');
      setLogo('');
      setBanner('slate');
      setDescription('');
      setLanguage('en');
      setCountry('');
      setNiche('');
      setTargetAudience('');
      setContentStyle('');
      setToneOfVoice('');
      setUrl('');
      setTimezone('UTC');
      setCurrency('USD');
      setCadence('1 video / week');
      setPublishDays(['Fri']);
      setPublishTime('17:00');
      setScheduleNotes('');
      setContentStrategy('');
    }
  }, [open, initialChannel]);

  if (!open) return null;

  const handleUploadImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleDay = (day: string) => {
    setPublishDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const channel: Channel = {
      id: initialChannel?.id ?? createId('ch'),
      name: name.trim() || t.common.untitled,
      creatorName: creatorName.trim() || 'Editorial Studio',
      logo: logo.trim(),
      banner: banner.trim() || 'slate',
      description: description.trim(),
      language,
      country: country.trim(),
      niche: niche.trim(),
      targetAudience: targetAudience.trim() || undefined,
      contentStyle: contentStyle.trim() || undefined,
      toneOfVoice: toneOfVoice.trim() || undefined,
      url: url.trim(),
      timezone,
      currency,
      publishingSchedule: {
        cadence: cadence.trim(),
        publishDays,
        publishTime,
        notes: scheduleNotes.trim(),
      },
      contentStrategy: contentStrategy.trim(),
      pinned: initialChannel?.pinned ?? false,
      archived: initialChannel?.archived ?? false,
      createdAt: initialChannel?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(channel, isNew);
    onClose();
  };

  const isPresetBanner = banner in COVER_ASSETS;
  const previewBannerImage = isPresetBanner
    ? COVER_ASSETS[banner as CoverId]?.image
    : banner || undefined;
  const previewBannerGradient = isPresetBanner
    ? COVER_ASSETS[banner as CoverId]?.gradient
    : COVER_ASSETS.slate.gradient;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? t.channels.newChannel : t.channels.editChannel}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#1f1f1f] shadow-2xl overflow-hidden animate-notion-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-2.5">
            <ChannelAvatar channel={{ name: name || 'C', logo, language }} size="sm" />
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {isNew ? t.channels.newChannel : t.channels.editChannel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Live Banner Preview */}
          <div className={`relative h-24 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 ${previewBannerGradient}`}>
            {previewBannerImage && (
              <img
                src={previewBannerImage}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-2.5 inset-x-3.5 flex items-center gap-2.5">
              <ChannelAvatar channel={{ name: name || 'C', logo, language }} size="md" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {name || t.channels.fields.name}
                </div>
                <div className="text-[11px] text-neutral-200 truncate">
                  {niche || creatorName}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.name} *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.creatorName}
              </span>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.niche}
              </span>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.country}
              </span>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.language}
              </span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              >
                <option value="en">English (LTR)</option>
                <option value="fa">فارسی (RTL)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.currency}
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as ChannelCurrency)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.timezone}
              </span>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.url}
              </span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://youtube.com/@..."
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            {/* Logo */}
            <div className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.logo}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, setLogo)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.channels.fields.uploadLogo}</span>
                </button>
              </div>
            </div>

            {/* Banner preset or custom */}
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.banner}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBanner(preset)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                      banner === preset
                        ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {t.episodes.covers[preset]}
                  </button>
                ))}
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, setBanner)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Upload className="w-3 h-3" />
                  <span>{t.editor.uploadImage}</span>
                </button>
              </div>
              <input
                type="text"
                value={isPresetBanner ? '' : banner}
                onChange={(e) => setBanner(e.target.value || 'library')}
                placeholder={t.channels.fields.bannerUrl}
                className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.description}
              </span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.targetAudience}
              </span>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.contentStyle}
              </span>
              <input
                type="text"
                value={contentStyle}
                onChange={(e) => setContentStyle(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.toneOfVoice}
              </span>
              <input
                type="text"
                value={toneOfVoice}
                onChange={(e) => setToneOfVoice(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>
          </div>

          {/* Publishing Schedule & Strategy */}
          <div className="pt-4 border-t border-neutral-200 dark:border-[#2c2c2c] space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t.channels.scheduleSection}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-medium text-neutral-600 dark:text-neutral-400">
                  {t.channels.fields.cadence}
                </span>
                <input
                  type="text"
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value)}
                  placeholder="2 videos / month"
                  className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-medium text-neutral-600 dark:text-neutral-400">
                  {t.channels.fields.publishTime}
                </span>
                <input
                  type="time"
                  value={publishTime}
                  onChange={(e) => setPublishTime(e.target.value)}
                  className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="font-medium text-neutral-600 dark:text-neutral-400 block">
                {t.channels.fields.publishDays}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((day) => {
                  const active = publishDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {t.channels.days[day] ?? day}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.scheduleNotes}
              </span>
              <input
                type="text"
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">
                {t.channels.fields.contentStrategy}
              </span>
              <textarea
                rows={2}
                value={contentStrategy}
                onChange={(e) => setContentStrategy(e.target.value)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-[#2e2e2e]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
