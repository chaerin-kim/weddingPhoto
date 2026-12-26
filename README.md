# AI Wedding Photo Generator

Next.js 기반 AI 웨딩 포토 생성기 MVP

## 기능

- 얼굴 사진 업로드
- 드레스 선택 (프리셋 또는 업로드)
- 참고 이미지 업로드 (선택)
- 자유 텍스트 프롬프트 입력
- Gemini 3.1 Flash Image를 통한 웨딩 포토 생성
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

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인하세요.

## 기술 스택

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Gemini API (Gemini 3.1 Flash Image)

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
