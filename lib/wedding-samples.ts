import type { PortraitSubjectCount, StudioAspectRatio } from '@/types/wedding';

export const WEDDING_SAMPLES = [
  { id: 'direct-flash', people: 1, label: '플래시 스냅', description: '디지털카메라 · 직광', imageUrl: '/wedding-editorial/direct-flash.jpg' },
  { id: 'white-cyclorama', people: 1, label: '화이트 스튜디오', description: '미니멀 전신 화보', imageUrl: '/wedding-editorial/white-cyclorama.jpg' },
  { id: 'window-silk', people: 1, label: '윈도 라이트', description: '자연광 · 실크 드레스', imageUrl: '/wedding-editorial/window-silk.jpg' },
  { id: 'monochrome-portrait', people: 1, label: '모노크롬', description: '흑백 · 인물 중심', imageUrl: '/wedding-editorial/monochrome-portrait.jpg' },
  { id: 'city-elopement', people: 1, label: '시티 브라이덜', description: '도심 스냅 · 움직임', imageUrl: '/wedding-editorial/city-elopement.jpg' },
  { id: 'garden-film', people: 1, label: '가든 필름', description: '야외 자연광 · 부케', imageUrl: '/wedding-editorial/garden-film.jpg' },
  { id: 'couple-flash', people: 2, label: '플래시 스냅', description: '디지털카메라 · 커플 상반신', imageUrl: '/wedding-editorial/couple-flash.jpg' },
  { id: 'couple-white', people: 2, label: '화이트 스튜디오', description: '화이트 배경 · 커플 전신', imageUrl: '/wedding-editorial/couple-white.jpg' },
  { id: 'couple-garden', people: 2, label: '가든 필름', description: '야외 자연광 · 나란히 걷기', imageUrl: '/wedding-editorial/couple-garden.jpg' },
] as const;

export const WEDDING_PORTFOLIOS = [
  { studio: '어뮤즈하우스', description: '정원 · 베일 컷', url: 'https://amusehouse.thewedd.com/' },
  { studio: '로라 스튜디오', description: '모던 실내 · 루프톱', url: 'https://www.directwedding.co.kr/studio/laura' },
  { studio: '세미앙', description: '흰 꽃 · 그리너리', url: 'https://semiang.thewedd.com/' },
  { studio: '스튜디오 고유', description: '도시적인 인물 화보', url: 'https://www.directwedding.co.kr/studio/storage-goyou' },
  { studio: '아뜰리에가든', description: '창가 자연광 · 흑백', url: 'https://ateliergardenstudio.com/gallery' },
] as const;

export const COUPLE_STUDIO_REFERENCES = [
  {
    id: 'veil',
    studio: '어뮤즈하우스',
    label: '베일 아래 마주 보는 순간',
    direction: '가로 상반신, 역광에 빛나는 베일, 서로에게 기울인 시선.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/513/2026/10/020-2.webp',
  },
  {
    id: 'garden-walk',
    studio: '어뮤즈하우스',
    label: '정원을 걷는 뒷모습',
    direction: '인물을 뒤에서 본 전신, 드레스 트레인과 긴 그림자가 만드는 대각선.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/513/2026/10/020-1.webp',
  },
  {
    id: 'window',
    studio: '아뜰리에가든',
    label: '창가에 기대어 앉은 두 사람',
    direction: '나란히 앉아 상대 어깨에 살짝 기대기, 밝은 창, 넓게 펼친 드레스.',
    photoUrl: 'https://ateliergardenstudio.com/uploads/2026/10/22c07798-3953-4cc0-becd-281cf0f71b71.jpg',
  },
  {
    id: 'monochrome',
    studio: '아뜰리에가든',
    label: '흑백 정원에서 층을 나눈 전신',
    direction: '서로 다른 높이에서 시선을 주고받는 구도, 흑백의 명암, 건축과 정원.',
    photoUrl: 'https://ateliergardenstudio.com/uploads/2026/10/a1b68c6b-eb7a-4736-9e64-91f00152a378.jpg',
  },
  {
    id: 'flowers',
    studio: '세미앙',
    label: '꽃 사이로 들어오는 빛',
    direction: '짙은 녹음 속에 손을 잡은 전신, 베일 위에 떨어지는 점광, 흰 꽃.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/505/2026/10/012-1.webp',
  },
] as const;

type CoupleMood = {
  id: string;
  referenceId: (typeof COUPLE_STUDIO_REFERENCES)[number]['id'];
  label: string;
  description: string;
  formatLabel: string;
  aspectRatio: StudioAspectRatio;
  palette: readonly [string, string, string];
  direction: string;
};

type StudioScene = Omit<CoupleMood, 'referenceId'> & {
  people: PortraitSubjectCount;
  referenceId?: CoupleMood['referenceId'];
};

export const CANDID_STUDIO_MOODS = [
  {
    id: 'sunlit-bouquet', people: 1, label: '햇살과 들꽃', description: '정원에서 꽃을 가까이 든 옆모습',
    formatLabel: '세로 · 야외 상반신', aspectRatio: '2:3', palette: ['#efc3c4', '#f9efe0', '#82956a'],
    direction: 'Vertical waist-up photograph in a real garden with dappled sun. The bride pauses in a soft three-quarter profile, gently smiling as she brings a loose pink and peach bouquet close. Pin a few small flowers into a loose updo with an airy veil. Keep the sky, lawn, and tree shadows in natural balance and leave a few loose strands of hair.',
  },
  {
    id: 'calla-studio', people: 1, label: '칼라 부케와 아이보리', description: '볼륨 있는 드레스와 가벼운 미소',
    formatLabel: '세로 · 앉은 자세', aspectRatio: '2:3', palette: ['#f4edde', '#c2b9a6', '#9aa176'],
    direction: 'Vertical seated studio portrait. Give the ivory dress room to spread into the foreground with tactile, imperfect fabric folds. The bride turns gently toward camera with loose hair and a small smile, holding a handful of white calla lilies just beside her cheek so her face stays visible. Use a quiet ivory-gray background with soft light from one side.',
  },
  {
    id: 'rings-to-camera', people: 2, label: '반지를 보여주는 순간', description: '낮은 카메라 앞에서 서로 기대어 웃는 두 사람',
    formatLabel: '세로 · 커플 상반신', aspectRatio: '2:3', palette: ['#f8ebe9', '#d3c3ac', '#2d3a47'],
    direction: 'Close vertical candid from a slightly low handheld angle. The two people lean together laughing and each shows a ring with one relaxed hand at a different height near the camera. Keep hands beside the faces and use moderate perspective so fingers stay believable. A loose veil drifts along the edge of frame outdoors in soft light.',
  },
  {
    id: 'ring-under-veil', people: 2, label: '베일 아래 반지', description: '나란히 고개를 숙여 손을 바라보는 순간',
    formatLabel: '세로 · 커플 상반신', aspectRatio: '2:3', palette: ['#f3ebdb', '#7d8970', '#3d4c64'],
    direction: 'Intimate vertical garden photograph. Both partners lower their gaze as one gently slides a wedding ring onto the other’s finger, with hands naturally centered and a small white calla bouquet nearby. A loose sheer veil catches the light over their heads, with both profiles still readable. Muted greens, soft overcast light, and subtle film grain.',
  },
  {
    id: 'petals-in-window', people: 2, label: '창가에 흩날리는 꽃잎', description: '햇살이 드는 벽 앞에서 마주 보고 웃는 커플',
    formatLabel: '세로 · 앉은 자세', aspectRatio: '2:3', palette: ['#efd6d5', '#fff2de', '#8e8b79'],
    direction: 'Vertical full-length candid of a seated couple at the base of an ivory studio wall. A real window throws a broad diagonal patch of afternoon sunshine across the wall and dress. The two look at each other and react with different smiles as a small handful of loose pink petals falls. Keep the hands relaxed and the petals sparse with believable motion.',
  },
  {
    id: 'garden-bubbles', people: 2, label: '비눗방울이 떠오르는 정원', description: '벤치에 앉아 자연스럽게 웃는 커플',
    formatLabel: '세로 · 야외 커플', aspectRatio: '2:3', palette: ['#f1c3cf', '#bbd5e1', '#76865d'],
    direction: 'Vertical garden snapshot of a couple seated on a simple wooden bench. One subject glances at the other while the other smiles toward the camera. A pale blue or ivory outfit and small pink floral details sit against dark green foliage. A few translucent soap bubbles drift at different distances and catch small flashes of real sunlight. Keep the scene relaxed and lightly grainy.',
  },
] as const satisfies readonly StudioScene[];

export const COUPLE_STUDIO_MOODS = [
  {
    id: 'soft-window', referenceId: 'window', label: '창가의 자연광', description: '밝은 창 곁에 나란히 앉은 두 사람',
    formatLabel: '세로 · 앉은 자세', aspectRatio: '2:3', palette: ['#f5efe5', '#c4af96', '#777c69'],
    direction: 'Vertical mid-length couple portrait. Seat the two subjects close on a pale linen bench beside a broad white studio window, weight resting naturally, the left subject leaning slightly toward the right shoulder. Use an ivory gown, a charcoal suit and soft daylight from one side. Keep both faces clear in a relaxed three-quarter view, with quiet space around them and realistic shadow detail.',
  },
  {
    id: 'warm-veil', referenceId: 'veil', label: '베일 너머의 빛', description: '따뜻한 역광 속에서 서로에게 기운 시선',
    formatLabel: '가로 · 상반신', aspectRatio: '3:2', palette: ['#f2e0c7', '#aa806a', '#51433a'],
    direction: 'Landscape waist-up outdoor couple portrait. Frame the two subjects in distinct three-quarter views, gently facing inward, with a translucent veil lifted loosely behind their heads so neither face is covered. Let late afternoon backlight catch fine fabric detail against muted earth tones. Keep a slight off-center documentary crop and a natural gesture rather than a posed kiss.',
  },
  {
    id: 'garden-dapple', referenceId: 'flowers', label: '정원의 점광', description: '흰 꽃과 녹음 사이를 손잡고 걷는 전신 컷',
    formatLabel: '세로 · 전신', aspectRatio: '2:3', palette: ['#ddd8c6', '#7c8566', '#303a2d'],
    direction: 'Vertical full-length couple photo, two people taking slightly uneven steps together and naturally holding hands. Use a real-looking garden path, deep layered foliage and sparse white flowers. Dappled sun catches only part of the veil and one shoulder. Use muted greens and a tailored charcoal suit, preserve a legible silhouette and leave both faces visible.',
  },
  {
    id: 'black-white-steps', referenceId: 'monochrome', label: '정원의 흑백', description: '계단의 높이 차와 한쪽에서 들어오는 빛',
    formatLabel: '세로 · 전신', aspectRatio: '2:3', palette: ['#e5e2d9', '#9f9b92', '#373633'],
    direction: 'Vertical full-length monochrome outdoor wedding photograph. Place the left subject one step lower than the right on a modest stone stair near foliage. Give both subjects space and distinct silhouettes. Use real black-and-white tonal separation, diffuse side light, balanced midtones and fine film grain. Keep both faces legible from slightly different angles.',
  },
] as const satisfies readonly CoupleMood[];

export const STUDIO_MOODS: readonly StudioScene[] = [
  ...CANDID_STUDIO_MOODS,
  ...COUPLE_STUDIO_MOODS.map((mood) => ({ ...mood, people: 2 as const })),
];
