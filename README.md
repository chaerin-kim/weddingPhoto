# AI Wedding Photo Generator

Next.js 기반 AI 웨딩 포토 생성기 MVP

## 기능

- 첫 화면에서 웨딩 무드보드, 검색, 카테고리, 브라우저에 저장한 사진 보기
- 화보 예시와 테이블·꽃 무드에서 제작 화면 바로 시작
- 얼굴 사진 업로드
- 드레스 선택 (프리셋 또는 업로드)
- 참고 이미지 업로드 (선택)
- 1인·커플 웨딩 에디토리얼 AI 샘플 선택과 실제 스튜디오 포트폴리오 보기
- 실제 촬영을 바탕으로 고른 커플 무드에서 두 사람의 얼굴 사진만으로 화보 생성
- 커플 화보에서 샘플 속 왼쪽·오른쪽에 사용할 얼굴 사진을 각각 지정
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

`.env.example`을 복사해 `.env.local`을 만들고 OpenAI에서 발급한 API 키를 추가하세요.

```bash
cp .env.example .env.local
```

```env
OPENAI_API_KEY=your_openai_api_key_here
```

모든 생성 모드에서 GPT Image 2.6 Sunburst를 사용합니다. Gemini를 사용하려면
`GEMINI_API_KEY` 또는 `GOOGLE_API_KEY`와 `IMAGE_PROVIDER=gemini`를 설정하고 개발 서버를 재시작하세요.
기존 `PORTRAIT_IMAGE_PROVIDER`도 호환됩니다. 실제 키는 프로젝트 루트의 `.env.local`에 저장하세요.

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
