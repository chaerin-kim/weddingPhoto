# AI Wedding Photo Generator

Next.js 기반 AI 웨딩 포토 생성기 MVP

## 기능

- 얼굴 사진 업로드
- 드레스 선택 (프리셋 또는 업로드)
- 참고 이미지 업로드 (선택)
- 스튜디오, 창가, 야외, 베일 샘플 선택과 원본 출처 보기
- 미소 프리셋과 직접 입력한 표정·분위기 요청
- 자유 텍스트 프롬프트 입력
- 샘플 기반 웨딩 화보 및 메이크업 보정 (GPT Image 또는 Gemini)
- 결과 이미지 다운로드

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.example`을 복사해 `.env.local`을 만들고 Google AI Studio에서 발급한 Gemini API 키를 추가하세요:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

기존 `GOOGLE_API_KEY` 이름도 지원합니다. 실제 키는 프로젝트 루트의 `.env.local`에 저장하세요.

화보 스튜디오와 사진 보정에서 GPT Image 2.6 Sunburst를 사용하려면 `OPENAI_API_KEY`를 추가하세요.
같은 옵션을 Gemini와 비교할 때는 `PORTRAIT_IMAGE_PROVIDER=gemini`로 설정한 뒤 개발 서버를 재시작하세요.
간단 모드와 핀 코멘트 모드는 Gemini 키를 사용합니다.

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인하세요.

## 기술 스택

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- OpenAI Images API 및 Gemini API

## 프로젝트 구조

```
app/
  page.tsx              # 메인 페이지
  layout.tsx            # 루트 레이아웃
  globals.css           # 전역 스타일
  api/
    generate/route.ts   # 이미지 생성 API
components/
  wedding/              # 웨딩 관련 컴포넌트
lib/
  gemini.ts           # Gemini API 클라이언트
  prompts.ts           # 프롬프트 생성 로직
  utils.ts             # 유틸리티 함수
  constants.ts         # 상수 정의
  download.ts          # 다운로드 함수
types/
  wedding.ts           # 타입 정의
```

## 주요 특징

- 단일 페이지 플로우로 간단한 UX
- 서버 사이드에서 안전한 API 키 관리
- 한국 웨딩 스튜디오 스타일 최적화
- 반응형 디자인

## 향후 확장 계획

- 4장 동시 생성
- 배경/포즈 프리셋
- 결과 갤러리
- 고화질 재생성
- 결제 시스템
