import type { Channel, Episode, PromptTemplate } from '../types/workspace';

export interface PromptTemplateVariable {
  key: string;
  token: string;
  descriptionEn: string;
  descriptionFa: string;
}

export const PROMPT_TEMPLATE_VARIABLES: PromptTemplateVariable[] = [
  { key: 'channel_name', token: '{{channel_name}}', descriptionEn: 'Active channel name', descriptionFa: 'نام کانال فعال' },
  { key: 'channel_niche', token: '{{channel_niche}}', descriptionEn: 'Channel niche / domain', descriptionFa: 'حوزه فعالیت کانال' },
  { key: 'video_title', token: '{{video_title}}', descriptionEn: 'Video project title', descriptionFa: 'عنوان پروژه ویدیویی' },
  { key: 'topic', token: '{{topic}}', descriptionEn: 'Topic or subject', descriptionFa: 'موضوع یا محور اصلی' },
  { key: 'target_audience', token: '{{target_audience}}', descriptionEn: 'Target audience', descriptionFa: 'مخاطبان هدف' },
  { key: 'content_language', token: '{{content_language}}', descriptionEn: 'Content language', descriptionFa: 'زبان محتوا' },
  { key: 'video_duration', token: '{{video_duration}}', descriptionEn: 'Target duration (min)', descriptionFa: 'مدت‌زمان هدف' },
  { key: 'content_style', token: '{{content_style}}', descriptionEn: 'Content style', descriptionFa: 'سبک محتوایی' },
  { key: 'tone_of_voice', token: '{{tone_of_voice}}', descriptionEn: 'Tone of voice', descriptionFa: 'لحن ارائه' },
  { key: 'category', token: '{{category}}', descriptionEn: 'Assigned category name', descriptionFa: 'نام دسته‌بندی' },
  { key: 'additional_instructions', token: '{{additional_instructions}}', descriptionEn: 'Extra notes / instructions', descriptionFa: 'دستورات تکمیلی' },
];

export interface RenderPromptContext {
  channel?: Channel | null;
  episode?: Episode | null;
  categoryName?: string;
  topicOverride?: string;
  additionalInstructions?: string;
}

export function renderPromptTemplate(
  templateText: string,
  ctx: RenderPromptContext
): string {
  const { channel, episode, categoryName = '', topicOverride, additionalInstructions = '' } = ctx;
  const langLabel =
    (channel?.language ?? 'en') === 'fa' ? 'Persian (فارسی)' : 'English';

  const values: Record<string, string> = {
    channel_name: channel?.name ?? '',
    channel_niche: channel?.niche ?? '',
    video_title: episode?.title ?? '',
    topic: topicOverride ?? (episode?.topic || episode?.civilization || ''),
    target_audience: channel?.targetAudience ?? '',
    content_language: langLabel,
    video_duration: episode?.durationMinutes ? `${episode.durationMinutes} min` : '',
    content_style: channel?.contentStyle ?? '',
    tone_of_voice: channel?.toneOfVoice ?? '',
    category: categoryName,
    additional_instructions: additionalInstructions,
  };

  return templateText.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    const val = values[key];
    return val !== undefined && val !== '' ? val : match;
  });
}

export function isGeneralPromptTemplate(tpl: PromptTemplate): boolean {
  return tpl.channelId === null || tpl.channelId === undefined || tpl.channelId === '';
}

export function getAvailablePromptTemplates(
  allTemplates: PromptTemplate[],
  activeChannelId: string
): PromptTemplate[] {
  return allTemplates.filter(
    (tpl) => isGeneralPromptTemplate(tpl) || tpl.channelId === activeChannelId
  );
}

export function getChannelPromptTemplates(
  allTemplates: PromptTemplate[],
  activeChannelId: string
): PromptTemplate[] {
  return allTemplates.filter((tpl) => tpl.channelId === activeChannelId);
}

export function getGeneralPromptTemplates(
  allTemplates: PromptTemplate[]
): PromptTemplate[] {
  return allTemplates.filter(isGeneralPromptTemplate);
}
