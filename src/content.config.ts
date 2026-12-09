import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projectLink = z.object({
  label: z.string(),
  href: z.url({ protocol: /^https$/ }),
  kind: z.enum(['source', 'documentation', 'live']),
  detailOnly: z.boolean().optional(),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      shortDescription: z.string(),
      detailDescription: z.string().optional(),
      displayOrder: z.number().int().nonnegative(),
      prominence: z.enum(['standard', 'wide']).default('standard'),
      category: z.enum(['Software', 'Systems / Infrastructure', 'Professional Work', 'AI / Automation']),
      status: z.enum(['shipped', 'active', 'in-development', 'archived']),
      statusLabel: z.string(),
      visible: z.boolean().default(true),
      detailPage: z.boolean().default(false),
      provisionalNote: z.string().optional(),
      role: z.string(),
      technologies: z.array(z.string()).default([]),
      engineeringHighlights: z.array(z.string()).default([]),
      links: z.array(projectLink).default([]),
      linksHeading: z.string().optional(),
      deployment: z.enum(['live', 'retired', 'not-public', 'not-deployed']),
      deploymentNote: z.string(),
      image: image().optional(),
      imageAlt: z.string().min(1).optional(),
      screenshotGallery: z.object({
        caption: z.string().optional(),
        primaryCaption: z.string().optional(),
        supporting: z.array(z.object({ image: image(), alt: z.string().min(1), caption: z.string().optional() })),
      }).optional(),
      mediaKind: z.enum(['interface', 'photograph']).default('interface'),
      cardImagePosition: z.enum(['center', 'center top']).default('center'),
      nextStep: z.string().optional(),
    }).superRefine((project, context) => {
      if (project.image && !project.imageAlt) {
        context.addIssue({ code: 'custom', path: ['imageAlt'], message: 'Project images require descriptive alt text.' });
      }
      if (project.screenshotGallery && !project.image) {
        context.addIssue({ code: 'custom', path: ['image'], message: 'A screenshot gallery requires a primary project image.' });
      }
      if (project.visible && project.deployment !== 'not-public' && !project.links.some((link) => link.kind === 'source')) {
        context.addIssue({ code: 'custom', path: ['links'], message: 'Public project records require a source destination.' });
      }
    }),
});

export const collections = { projects };
