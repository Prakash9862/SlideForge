import { z } from "zod";

export const SlideTypeSchema = z.enum(["title", "bullets", "quote", "image"]);

export const SlideSchema = z.object({
  id: z.string().min(1),
  type: SlideTypeSchema,
  title: z.string().optional(),
  subtitle: z.string().optional(),
  bullets: z.array(z.string().min(1)).optional(),
  quote: z.string().optional(),
  imageUrl: z.string().url().optional(),
  speakerNotes: z.string().optional(),
  layout: z
    .object({
      variant: z.string().optional(), // ex: "center", "left", "split"
    })
    .optional(),
});

export const PresentationSchema = z.object({
  id: z.string().min(1).optional(), // DB will fill
  title: z.string().min(1),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  slides: z.array(SlideSchema).min(1),
});

export type SlideType = z.infer<typeof SlideTypeSchema>;
export type Slide = z.infer<typeof SlideSchema>;
export type Presentation = z.infer<typeof PresentationSchema>;

export const GenerateRequestSchema = z.object({
  prompt: z.string().min(1),
  // later: tone, language, brand kit, length, etc.
});

export const GenerateResponseSchema = z.object({
  presentation: PresentationSchema,
});
