import { DressPreset } from '@/types/wedding';

export const DRESS_PRESETS: DressPreset[] = [
  {
    id: 'dress-01',
    name: 'Ivory Satin Mermaid',
    imageUrl: '/dresses/dress-01.png',
    prompt: 'ivory satin mermaid wedding dress, elegant silhouette, luxurious bridal styling',
  },
  {
    id: 'dress-02',
    name: 'Classic A-Line Lace',
    imageUrl: '/dresses/dress-02.png',
    prompt: 'classic A-line lace wedding dress, romantic bridal styling, soft elegant texture',
  },
  {
    id: 'dress-03',
    name: 'Minimal Silk Gown',
    imageUrl: '/dresses/dress-03.png',
    prompt: 'minimal silk wedding gown, clean silhouette, modern bridal style',
  },
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
