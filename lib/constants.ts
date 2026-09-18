import { DressPreset } from '@/types/wedding';

export const DRESS_PRESETS: DressPreset[] = [
  {
    id: 'dress-01',
    name: 'Sleek Satin Mermaid',
    imageUrl: '/dresses/dress-01.jpg',
    prompt: 'sleek ivory satin mermaid wedding dress with sweetheart neckline, strapless fitted bodice, dramatic trumpet skirt with train, minimalist luxurious bridal styling',
  },
  {
    id: 'dress-02',
    name: 'Draped Satin A-Line',
    imageUrl: '/dresses/dress-02.jpg',
    prompt: 'strapless ivory satin A-line wedding dress with draped ruched bodice, sweetheart neckline, voluminous flowing skirt with train, dramatic elegant bridal styling',
  },
  {
    id: 'dress-03',
    name: 'Beaded Lace Ball Gown',
    imageUrl: '/dresses/dress-03.jpg',
    prompt: 'romantic wedding ball gown with intricate beaded floral lace bodice, sheer illusion V-neckline and short sleeves, sparkling embellished tulle skirt, luxurious bridal styling',
  },
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
