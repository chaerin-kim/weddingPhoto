import { WEDDING_SAMPLES } from './wedding-samples';
import type { PortraitSubjectCount } from '@/types/wedding';

export const BOARD_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'couple', label: '커플 화보' },
  { id: 'solo', label: '1인 화보' },
  { id: 'dress', label: '드레스' },
  { id: 'details', label: '꽃과 테이블' },
] as const;

export type BoardCategory = (typeof BOARD_CATEGORIES)[number]['id'];

export type BoardAction =
  | { kind: 'sample'; id: string; people: PortraitSubjectCount }
  | { kind: 'mood'; id: string; prompt: string };

export type BoardItem = {
  id: string;
  title: string;
  description: string;
  category: Exclude<BoardCategory, 'all'>;
  image: string;
  ratio: string;
  tags: string;
  action?: BoardAction;
  credit?: { name: string; url: string };
  generated?: boolean;
};

const ratios = ['2/3', '3/4', '1/1', '2/3', '4/5'] as const;

function portrait(id: (typeof WEDDING_SAMPLES)[number]['id'], ratio: string, tags: string): BoardItem {
  const sample = WEDDING_SAMPLES.find(({ id: candidate }) => candidate === id)!;
  return {
    id,
    title: sample.label,
    description: sample.description,
    category: sample.people === 2 ? 'couple' : 'solo',
    image: sample.imageUrl,
    ratio,
    tags,
    generated: true,
    action: { kind: 'sample', id, people: sample.people },
  };
}

export const WEDDING_BOARD: readonly BoardItem[] = [
  portrait('couple-garden', '2/3', '신랑 신부 커플 정원 야외 자연광 베일 그린 필름'),
  {
    id: 'garden-tablescape', title: '정원의 테이블', description: '꽃을 중심으로 한 야외 테이블 세팅',
    category: 'details', image: '/wedding-board/garden-tablescape.jpg', ratio: '4/3', tags: '테이블 꽃 플라워 가든 디테일 야외 자연광',
    credit: { name: 'Bruno Ngarukiye · Unsplash', url: 'https://unsplash.com/photos/a-beautifully-set-outdoor-dining-table-with-floral-arrangements-olOdSVw5THI' },
    action: { kind: 'mood', id: 'garden-dapple', prompt: '정원 웨딩의 차분한 녹음과 흰 꽃이 두 사람 주변에 자연스럽게 어우러지게 하고, 따뜻한 자연광을 유지해주세요.' },
  },
  portrait('window-silk', '4/5', '창가 자연광 실크 차분한 아이보리 포즈'),
  {
    id: 'candle-dinner', title: '촛불과 아이보리 린넨', description: '밤의 다이닝 · 낮은 조도와 따뜻한 그림자',
    category: 'details', image: '/wedding-board/candle-dinner.jpg', ratio: '2/3', tags: '테이블 밤 촛불 웨딩 디테일 테이블 다이닝',
    credit: { name: 'Alexander Mass · Unsplash', url: 'https://unsplash.com/photos/a-formal-table-setting-with-floral-arrangements-and-candles-0-W_kNjD4KE' },
    action: { kind: 'mood', id: 'warm-veil', prompt: '따뜻한 촛불이 느껴지는 차분한 색감, 아이보리 린넨과 소박한 꽃 장식의 분위기를 더해주세요.' },
  },
  portrait('couple-flash', '4/5', '커플 디지털카메라 플래시 직광 미소 스냅'),
  {
    id: 'silk-dress', title: '아이보리 새틴 머메이드', description: '드레스 · 매끈한 새틴과 긴 트레인',
    category: 'dress', image: '/dresses/dress-01.jpg', ratio: '2/3', tags: '드레스 실크 새틴 아이보리 머메이드',
  },
  portrait('monochrome-portrait', '3/4', '흑백 모노크롬 베일 인물 클로즈업'),
  {
    id: 'blush-bouquet', title: '블러시 핑크 부케', description: '연한 분홍과 아이보리의 꽃 디테일',
    category: 'details', image: '/wedding-board/blush-bouquet.jpg', ratio: '4/5', tags: '부케 꽃 플라워 로즈 핑크 아이보리 웨딩 디테일',
    credit: { name: 'Marina Abrosimova · Unsplash', url: 'https://unsplash.com/photos/pink-and-white-flower-bouquet-QmwV53wTxHc' },
    action: { kind: 'mood', id: 'soft-window', prompt: '블러시 핑크와 크림색의 부드러운 색감, 은은한 정원 장미 부케가 어울리는 분위기를 더해주세요.' },
  },
  ...([
    ['couple-white', '커플 미니멀 스튜디오 흰 배경 전신'],
    ['garden-film', '정원 야외 그린 꽃 부케 필름'],
    ['direct-flash', '디지털카메라 플래시 클로즈업 미소'],
    ['white-cyclorama', '화이트 스튜디오 전신 미니멀 실크 조명'],
    ['city-elopement', '도심 야외 시티 거리 전신 스냅'],
  ] as const).map(([id, tags], index) => portrait(id, ratios[index], tags)),
  {
    id: 'lace-dress', title: '자수 레이스 드레스', description: '드레스 · 구조감 있는 라인과 디테일',
    category: 'dress', image: '/dresses/dress-03.jpg', ratio: '3/4', tags: '드레스 레이스 자수 웨딩 실루엣',
  },
  {
    id: 'reception-flowers', title: '꽃을 놓은 리셉션', description: '자연스러운 꽃 장식과 잔이 놓인 실내 테이블',
    category: 'details', image: '/wedding-board/reception-flowers.jpg', ratio: '3/4', tags: '꽃 플라워 리셉션 테이블 테이블웨어 화이트 디테일',
    credit: { name: 'Ben Atkins · Unsplash', url: 'https://unsplash.com/photos/a-beautifully-set-table-for-a-wedding-reception-zjJiX9txwRU' },
    action: { kind: 'mood', id: 'soft-window', prompt: '자연스러운 꽃 장식과 맑은 유리잔이 어우러진 가벼운 웨딩 리셉션의 분위기를 더해주세요.' },
  },
  {
    id: 'veil-reference', title: '부드러운 베일 윤곽', description: '베일과 레이스를 가까이 본 인물 컷',
    category: 'solo', image: '/wedding-samples/veil-portrait.jpg', ratio: '1/1', tags: '베일 클로즈업 헤어 메이크업 레이스',
    credit: { name: 'Thuận Oanh · Pexels', url: 'https://www.pexels.com/photo/close-up-shot-of-a-beautiful-woman-in-white-wedding-veil-13632878/' },
  },
];
