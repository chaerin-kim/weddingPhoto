export const WEDDING_SAMPLES = [
  { id: 'white-cyclorama', people: 1, label: '화이트 스튜디오', description: '미니멀 전신 화보', imageUrl: '/wedding-editorial/white-cyclorama.jpg' },
  { id: 'direct-flash', people: 1, label: '플래시 스냅', description: '디지털카메라 · 직광', imageUrl: '/wedding-editorial/direct-flash.jpg' },
  { id: 'window-silk', people: 1, label: '윈도 라이트', description: '자연광 · 실크 드레스', imageUrl: '/wedding-editorial/window-silk.jpg' },
  { id: 'monochrome-portrait', people: 1, label: '모노크롬', description: '흑백 · 인물 중심', imageUrl: '/wedding-editorial/monochrome-portrait.jpg' },
  { id: 'city-elopement', people: 1, label: '시티 브라이덜', description: '도심 스냅 · 움직임', imageUrl: '/wedding-editorial/city-elopement.jpg' },
  { id: 'garden-film', people: 1, label: '가든 필름', description: '야외 자연광 · 부케', imageUrl: '/wedding-editorial/garden-film.jpg' },
  { id: 'couple-white', people: 2, label: '화이트 스튜디오', description: '화이트 배경 · 커플 전신', imageUrl: '/wedding-editorial/couple-white.jpg' },
  { id: 'couple-flash', people: 2, label: '플래시 스냅', description: '디지털카메라 · 커플 상반신', imageUrl: '/wedding-editorial/couple-flash.jpg' },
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
    studio: '어뮤즈하우스',
    label: '베일 아래 마주 보는 순간',
    direction: '가로 상반신, 역광에 빛나는 베일, 서로에게 기울인 시선.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/513/2026/10/020-2.webp',
  },
  {
    studio: '어뮤즈하우스',
    label: '정원을 걷는 뒷모습',
    direction: '인물을 뒤에서 본 전신, 드레스 트레인과 긴 그림자가 만드는 대각선.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/513/2026/10/020-1.webp',
  },
  {
    studio: '아뜰리에가든',
    label: '창가에 기대어 앉은 두 사람',
    direction: '나란히 앉아 상대 어깨에 살짝 기대기, 밝은 창, 넓게 펼친 드레스.',
    photoUrl: 'https://ateliergardenstudio.com/uploads/2026/10/22c07798-3953-4cc0-becd-281cf0f71b71.jpg',
  },
  {
    studio: '아뜰리에가든',
    label: '흑백 정원에서 층을 나눈 전신',
    direction: '서로 다른 높이에서 시선을 주고받는 구도, 흑백의 명암, 건축과 정원.',
    photoUrl: 'https://ateliergardenstudio.com/uploads/2026/10/a1b68c6b-eb7a-4736-9e64-91f00152a378.jpg',
  },
  {
    studio: '세미앙',
    label: '꽃 사이로 들어오는 빛',
    direction: '짙은 녹음 속에 손을 잡은 전신, 베일 위에 떨어지는 점광, 흰 꽃.',
    photoUrl: 'https://thewedd.com/wp-content/uploads/sites/505/2026/10/012-1.webp',
  },
] as const;
