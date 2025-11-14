import { z } from 'zod';

export const lyricsSchema = z.object({
  title: z.string().min(2, '标题至少需要 2 个字符'),
  title_en: z.string().min(2, '英文标题至少需要 2 个字符'),
  lyrics: z
    .string()
    .min(10, '歌词需要更长一些')
    .describe('包含多行歌词，使用换行符分隔'),
  inspiration: z
    .string(),
  lyrics_en: z
    .string().describe('包含多行歌词，使用换行符分隔'),
});

export type LyricsPayload = z.infer<typeof lyricsSchema>;
