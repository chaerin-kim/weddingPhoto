# AI 웨딩 포토 생성기 MVP 구현 가이드

이 문서는 **Cursor / Codex**에게 그대로 참고시키기 위한 구현 지침서다.  
목표는 **Next.js + Tailwind** 기반으로 빠르게 동작하는 개인용 MVP를 만드는 것이다.

---

## 1. 프로젝트 목표

사용자가 아래 입력을 넣으면,

1. 본인 얼굴 사진 업로드
2. 드레스 선택 또는 드레스 이미지 업로드
3. 참고하고 싶은 웨딩 사진 업로드(스타일 레퍼런스)
4. 원하는 연출을 텍스트로 입력

AI가 아래를 반영한 결과 이미지를 생성한다.

- 얼굴은 최대한 자연스럽고 실제 본인과 유사하게
- 드레스는 선택/업로드한 스타일을 반영
- 배경과 조명은 웨딩 스튜디오 촬영처럼 자연스럽게
- 피부는 깨끗하고 결점이 거의 없는 상태
- 전체 결과물은 **“AI 티가 적고, DSLR 고화질 웨딩 촬영 느낌”**이 나야 함

핵심 UX는 다음이다.

- 별도 회원가입 없이 바로 사용 가능
- 입력 → 생성 → 결과 확인 → 다운로드
- 개인 프로젝트용 MVP라서 DB 없이 시작 가능
- Next.js 단일 프로젝트로 구현

---

## 2. 기술 스택

반드시 아래 스택 기준으로 구현한다.

- **Next.js App Router**
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui** 사용 가능
- 상태관리는 최대한 단순하게 (`useState`, 필요 시 `useReducer`)
- 서버는 별도 백엔드 없이 **Next.js Route Handler** 사용
- AI 호출은 **OpenAI Images API** 사용
- 배포는 Vercel 염두

절대 초기에 넣지 말 것:

- 별도 Express / NestJS 서버
- DB
- 인증
- 결제
- 관리자 페이지
- 복잡한 큐 시스템

---

## 3. MVP 범위

### 포함해야 하는 기능

#### 3.1 입력
- 본인 얼굴 사진 1장 업로드
- 드레스 선택(기본 카탈로그) 또는 드레스 이미지 업로드
- 참고 웨딩사진 업로드(선택)
- 자유 텍스트 입력
  - 예: `디지털 카메라를 서로 들고 마주보게 해줘`
  - 예: `한옥 웨딩 촬영 느낌으로 바꿔줘`
  - 예: `필름 카메라 감성으로 바꿔줘`

#### 3.2 생성
- OpenAI 이미지 생성/편집 API를 통해 1장 생성
- 우선은 **1장만 생성**하고 결과 확인
- 나중에 4장 생성은 확장 포인트로 남김

#### 3.3 결과
- 생성 결과를 큰 프리뷰로 보여주기
- 다운로드 버튼 제공
- 로딩/에러 UI 제공

---

## 4. 사용자 흐름

### 기본 플로우

1. 랜딩 또는 단일 생성 페이지 진입
2. 얼굴 사진 업로드
3. 드레스 선택 또는 업로드
4. 참고 이미지 업로드(선택)
5. 원하는 연출 텍스트 입력
6. `생성하기` 클릭
7. 로딩 상태 표시
8. 결과 이미지 출력
9. `다운로드` 버튼 클릭

### UX 원칙

- 한 화면에서 대부분 해결되는 single-page flow 선호
- 단계형(stepper)은 있어도 되지만, 지나치게 복잡하게 만들지 말 것
- 업로드 파일은 즉시 미리보기 보여줄 것
- 사용자가 어떤 입력을 안 넣었는지 쉽게 알 수 있게 할 것

---

## 5. 품질 관련 핵심 원칙

이 앱의 성공 여부는 모델보다 **입력 가이드와 프롬프트 설계**에 달려 있다.

### 얼굴 사진 가이드
업로드 UI 근처에 다음 안내문을 넣어라.

- 정면 또는 45도 각도 추천
- 얼굴이 너무 가려지지 않은 사진
- 셀카 왜곡이 심하지 않은 사진 권장
- 조명이 어둡거나 필터가 강한 사진은 피할 것
- 마스크, 선글라스, 과한 보정 사진은 비추천

### 드레스 이미지 가이드
- 가능하면 정면에 가깝고 배경이 복잡하지 않은 드레스 사진 권장
- 누끼가 아니어도 되지만, 드레스가 잘 보이는 사진이 유리
- 너무 구겨진 사진, 썸네일, 저화질 이미지는 지양

### 참고 이미지 가이드
- 참고 이미지는 **복제**가 아니라 **스타일/구도/조명/분위기 참고용**임을 안내
- 너무 복잡한 군중 사진보다는 웨딩 촬영 예시 이미지가 더 적합

---

## 6. 구현 방향

### 핵심 전략
이 MVP는 **정확한 face swap 제품**이 아니라,

- 사용자 얼굴 참조
- 드레스 스타일 참조
- 레퍼런스 이미지의 분위기 참조
- 텍스트 지시로 최종 장면 생성

을 합친 **AI 웨딩 포토 생성기**로 구현한다.

즉, “원본 사진을 그대로 정밀 보정”보다,
**“입력들을 참고해서 웨딩 스튜디오 결과물처럼 자연스럽게 재생성”**하는 방향이다.

---

## 7. 폴더 구조

다음 폴더 구조를 기본으로 구현한다.

```txt
app/
  page.tsx
  api/
    generate/route.ts
components/
  wedding/
    upload-card.tsx
    dress-selector.tsx
    prompt-input.tsx
    result-panel.tsx
    generate-button.tsx
    file-preview.tsx
lib/
  openai.ts
  prompts.ts
  utils.ts
  download.ts
  constants.ts
types/
  wedding.ts
public/
  dresses/
    dress-01.jpg
    dress-02.jpg
    dress-03.jpg
```

초기에는 페이지를 최대한 단순하게 유지하고, 나중에 라우트를 분리할 수 있게 작성한다.

---

## 8. 화면 구성 요구사항

### 메인 페이지 구성

한 페이지 안에 아래 섹션을 세로로 배치한다.

#### 8.1 헤더
- 서비스명 예시: `AI Wedding Photo Maker`
- 짧은 설명
  - 예: `드레스, 배경, 분위기를 선택하고 나만의 웨딩 화보를 빠르게 만들어보세요.`

#### 8.2 얼굴 업로드 영역
- 카드 UI
- 파일 업로드 버튼
- 업로드 후 썸네일 미리보기
- 이미지 삭제/교체 버튼

#### 8.3 드레스 영역
탭 2개 제공:
- `추천 드레스 선택`
- `내 드레스 업로드`

`추천 드레스 선택` 탭에서는 카드형 그리드로 기본 드레스 썸네일 노출.
선택된 드레스는 테두리/배지로 강조.

#### 8.4 참고 이미지 업로드 영역
- 선택 기능
- 업로드 후 썸네일 미리보기
- 없으면 건너뛸 수 있어야 함

#### 8.5 텍스트 입력 영역
- textarea
- placeholder 예시 포함
  - `예: 디지털 카메라를 서로 들고 마주보게 해줘`
  - `예: 한옥 웨딩 촬영 느낌으로 바꿔줘`

#### 8.6 생성 버튼
- 주요 CTA 버튼
- 로딩 중 비활성화
- 필수 입력이 부족하면 안내

#### 8.7 결과 영역
- 결과 이미지 크게 노출
- 다운로드 버튼
- 다시 생성 버튼(선택)
- 에러 메시지 영역

---

## 9. 타입 정의

`types/wedding.ts`에 아래 타입을 만든다.

```ts
export type DressPreset = {
  id: string;
  name: string;
  imageUrl: string;
  prompt: string;
};

export type GenerateWeddingRequest = {
  faceImageBase64: string;
  dressMode: 'preset' | 'upload';
  dressPresetId?: string;
  dressImageBase64?: string;
  referenceImageBase64?: string;
  userPrompt?: string;
};

export type GenerateWeddingResponse = {
  success: boolean;
  imageBase64?: string;
  error?: string;
};
```

---

## 10. 기본 드레스 카탈로그

초기에는 하드코딩된 드레스 카탈로그를 사용한다.

예시:

```ts
export const DRESS_PRESETS = [
  {
    id: 'dress-01',
    name: 'Ivory Satin Mermaid',
    imageUrl: '/dresses/dress-01.jpg',
    prompt: 'ivory satin mermaid wedding dress, elegant silhouette, luxurious bridal styling',
  },
  {
    id: 'dress-02',
    name: 'Classic A-Line Lace',
    imageUrl: '/dresses/dress-02.jpg',
    prompt: 'classic A-line lace wedding dress, romantic bridal styling, soft elegant texture',
  },
  {
    id: 'dress-03',
    name: 'Minimal Silk Gown',
    imageUrl: '/dresses/dress-03.jpg',
    prompt: 'minimal silk wedding gown, clean silhouette, modern bridal style',
  },
];
```

중요:
- 드레스 프리셋은 이미지와 함께 **prompt 설명 텍스트**를 반드시 가진다.
- 초기 품질 확보를 위해 드레스 업로드보다 프리셋 선택이 더 잘 동작하도록 UX를 설계한다.

---

## 11. OpenAI 연동 방식

### 목표
- API 키는 클라이언트에 노출하면 안 된다.
- 반드시 `app/api/generate/route.ts`에서 호출한다.

### 환경변수

`.env.local`

```env
OPENAI_API_KEY=your_api_key_here
```

### OpenAI 클라이언트

`lib/openai.ts`

```ts
import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
```

---

## 12. 프롬프트 설계 원칙

프롬프트는 반드시 구조화해서 조합한다.

### 기본 시스템 성격
항상 아래 방향을 유지한다.

- luxury Korean wedding studio portrait
- realistic DSLR photography
- natural facial proportions
- smooth and clean skin retouching
- elegant bridal styling
- high-end studio lighting
- premium wedding editorial look
- photorealistic, natural, not cartoonish

### 반드시 피해야 하는 것
- over-stylized
- anime
- illustration
- plastic skin
- distorted hands
- extra fingers
- deformed face
- uncanny AI look

### 프롬프트 생성 규칙
`lib/prompts.ts`에서 아래 로직을 만든다.

1. 기본 웨딩 촬영 베이스 프롬프트
2. 드레스 설명 추가
3. 참고 이미지가 있을 경우 “composition, mood, and lighting inspired by the reference image” 문구 추가
4. 사용자 입력 텍스트 추가
5. 마지막에 품질 제약 문구 추가

예시 함수:

```ts
export function buildWeddingPrompt(params: {
  dressPrompt?: string;
  userPrompt?: string;
  hasReferenceImage?: boolean;
}) {
  const parts = [
    'A luxury Korean wedding studio portrait, photorealistic DSLR photo, elegant bridal editorial style.',
    'Natural facial proportions, realistic skin texture with soft flawless retouching, refined makeup, premium studio lighting.',
    'The final image must look like a real high-end wedding photo, not an AI illustration.',
  ];

  if (params.dressPrompt) {
    parts.push(`Wedding dress style: ${params.dressPrompt}.`);
  }

  if (params.hasReferenceImage) {
    parts.push('Use the uploaded reference image only as inspiration for composition, mood, lighting, and overall wedding photo direction.');
  }

  if (params.userPrompt) {
    parts.push(`Additional direction from the user: ${params.userPrompt}.`);
  }

  parts.push('Avoid deformed anatomy, distorted hands, extra fingers, uncanny face, fake-looking skin, cartoon style, and low-quality AI artifacts.');

  return parts.join(' ');
}
```

---

## 13. API Route 요구사항

`app/api/generate/route.ts`에서 해야 하는 일:

1. 요청 body 파싱
2. 필수값 검증
3. 드레스 preset 선택 시 해당 prompt 조회
4. 최종 프롬프트 생성
5. OpenAI Images API 호출
6. 결과 base64 반환
7. 에러 핸들링

### 주의사항
- 최대한 타입 안전하게 작성
- 오류 메시지는 프론트에서 바로 보여줄 수 있게 반환
- 업로드 이미지가 없는 경우 400 응답
- OpenAI 에러 메시지는 내부 로그만 남기고, 사용자 메시지는 친절하게 바꿔 반환

---

## 14. 파일 처리 방식

초기 MVP에서는 DB와 파일 스토리지를 쓰지 않는다.

### 처리 방식
- 업로드된 파일은 브라우저에서 읽어 base64로 변환
- API 요청 body에 base64 문자열 포함
- 서버에서 OpenAI 호출
- 결과도 base64로 받아 프론트에 표시

### 장점
- 구현 속도 빠름
- 별도 스토리지 불필요
- 개인용 MVP에 적합

### 제한
- 파일 크기가 너무 크면 안 됨
- 초기에는 업로드 파일 크기를 5MB 내외로 제한

---

## 15. 프론트 구현 요구사항

### 상태 예시

```ts
const [faceImage, setFaceImage] = useState<string | null>(null);
const [dressMode, setDressMode] = useState<'preset' | 'upload'>('preset');
const [selectedDressId, setSelectedDressId] = useState<string | null>('dress-01');
const [uploadedDressImage, setUploadedDressImage] = useState<string | null>(null);
const [referenceImage, setReferenceImage] = useState<string | null>(null);
const [userPrompt, setUserPrompt] = useState('');
const [resultImage, setResultImage] = useState<string | null>(null);
const [isGenerating, setIsGenerating] = useState(false);
const [error, setError] = useState<string | null>(null);
```

### 생성 버튼 클릭 시 동작
- 얼굴 이미지 없으면 중단
- dressMode가 `upload`인데 드레스 이미지 없으면 중단
- API 호출 전 에러 초기화
- API 호출 후 결과 이미지 세팅
- 로딩 종료

---

## 16. 다운로드 기능

`lib/download.ts` 예시:

```ts
export function downloadBase64Image(base64: string, filename = 'wedding-photo.png') {
  const a = document.createElement('a');
  a.href = `data:image/png;base64,${base64}`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
```

결과 영역에서 다운로드 버튼 누르면 이 함수를 호출한다.

---

## 17. 디자인 방향

전체 UI는 아래 느낌으로 구성한다.

- 화이트/아이보리/라이트 그레이 중심
- 너무 화려하지 않고 고급스러운 웨딩 브랜드 느낌
- 카드 UI와 넉넉한 여백
- 여성향 서비스 느낌이 나되 과하게 장식적이지 않게
- 결과 이미지는 최대한 크게 보여줄 것

Tailwind 스타일 방향:
- `max-w-6xl mx-auto`
- `rounded-2xl`
- `border border-neutral-200`
- `bg-white`
- `shadow-sm`
- 버튼은 주요 CTA만 진하게

---

## 18. 에러/예외 처리

반드시 아래 케이스를 처리한다.

- 얼굴 이미지 누락
- 드레스 업로드 모드인데 드레스 이미지 없음
- OpenAI 응답 실패
- OpenAI 키 누락
- 너무 큰 이미지 업로드
- 지원하지 않는 파일 포맷 업로드

사용자 메시지는 예시처럼 친절하게 제공한다.

- `얼굴 사진을 먼저 업로드해주세요.`
- `드레스 업로드 모드에서는 드레스 이미지를 넣어야 해요.`
- `이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.`

---

## 19. 금지 사항

아래는 구현하지 말 것.

- 처음부터 멀티페이지 복잡한 구조
- 불필요한 전역 상태 관리 라이브러리
- 불필요한 디자인 시스템 구축
- 로그인/회원가입
- 데이터베이스 연동
- 관리자 CMS
- 지나치게 세분화된 폴더 분리
- 이미지 업로드를 S3에 저장하는 구조

이 프로젝트의 1차 목적은 **빠른 동작 확인**이다.

---

## 20. 확장 포인트(지금은 구현하지 않음)

향후 확장 후보:

- 1장 생성이 아니라 4장 생성
- 사용자가 마음에 드는 결과만 고화질 재생성
- 결과 재편집 기능
- 배경 preset 선택기
- 포즈 preset 선택기
- 결제
- 저장 갤러리
- 가상 피팅 전용 모델(FASHN 등) 추가

하지만 현재 커밋 범위에는 넣지 말고, 구조만 확장 가능하게 설계한다.

---

## 21. Cursor / Codex 작업 지시문

아래 지시를 우선순위대로 수행하라.

### 1단계
- Next.js App Router 기준으로 프로젝트 구조를 만든다.
- 단일 메인 페이지에서 작동하는 AI 웨딩 포토 생성 UI를 만든다.
- Tailwind 기반으로 고급스럽고 심플한 UI를 구현한다.

### 2단계
- 얼굴 업로드, 드레스 preset 선택, 드레스 업로드, 참고 이미지 업로드, 프롬프트 입력을 구현한다.
- 각 파일은 즉시 썸네일 미리보기가 가능해야 한다.

### 3단계
- `/api/generate` route handler를 구현한다.
- OpenAI API 키는 서버에서만 사용한다.
- 프롬프트는 `lib/prompts.ts`에서 조합한다.

### 4단계
- 결과 이미지를 화면에 보여주고 다운로드할 수 있게 한다.
- 로딩/에러 상태를 보기 좋게 표시한다.

### 5단계
- 코드 품질을 정리한다.
- 컴포넌트 분리, 타입 분리, 중복 제거를 진행한다.
- 과도한 추상화는 피한다.

---

## 22. 구현 시 중요한 판단 기준

어떤 구현 선택지가 여러 개라면 아래 기준을 따른다.

1. **더 단순한 구조를 우선한다**
2. **빠르게 실행 가능한 MVP를 우선한다**
3. **나중에 확장 가능한 형태면 충분하다**
4. **현재는 개인 프로젝트이므로 운영 복잡도를 늘리지 않는다**
5. **UI 완성도는 높되 코드 구조는 과하게 무겁지 않게 한다**

---

## 23. 최종 목표 한 줄 요약

> 얼굴 사진, 드레스, 참고 이미지, 텍스트 지시를 받아서 **실제 웨딩 스튜디오에서 DSLR로 찍은 것처럼 자연스러운 AI 웨딩 포토**를 생성하는 개인용 MVP를 Next.js 하나로 빠르게 구현한다.

