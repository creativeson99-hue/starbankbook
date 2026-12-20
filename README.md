# 별 통장 (리워드 통장)

초등 저학년 아이가 과제·시험을 잘 해내면 별을 모으고, 부모가 정한 상품으로 바꾸는 가족용 웹앱.

Next.js 16 (App Router) · Tailwind CSS 4 · Drizzle ORM · Neon Postgres · Vercel

## 진행 상황

| 주차 | 내용 | 상태 |
| --- | --- | --- |
| 1 | 프로젝트 세팅, DB 스키마, 가입·로그인·세션, 역할별 접근 제어 | 완료 |
| 2 | 가족 관리, 적립 규칙·상점 상품 관리(아이콘·재고·예시), 아이 화면 목록 미리보기 | 완료 |
| 3 | 적립 신청·승인·거절·취소, 바로 적립·조정, 원장 트랜잭션, 통장 내역, 축하 효과 | 완료 |
| 4 | 상점 구매(확인 창), 재고 차감, 전달 완료, 거절·별/재고 환불, 내가 산 것 | 완료 |
| 5 | 홈 화면에 추가(PWA, "별 통장"), 메뉴 표시·처리할 일 배지, 로딩·오류·없는 페이지 화면, 관리자 홈 선물 목록 | 완료 |

## 시작하기

1. Neon에서 프로젝트를 만들고 pooled connection string을 복사한다.
2. `.env.example`을 `.env.local`로 복사하고 값을 채운다.
   - `SESSION_SECRET`: `openssl rand -base64 32`
   - `SIGNUP_CODE`: 부모 가입 때 입력할 가족 전용 코드
3. 설치와 DB 마이그레이션:

```bash
npm install
npm run db:migrate   # .env.local의 DATABASE_URL로 테이블 생성
npm run dev
```

4. http://localhost:3000/signup 에서 가입 코드로 부모 계정을 만들고, `가족` 메뉴에서 아이 계정과 두 번째 부모 계정을 추가한다.

## 폰 홈 화면에 추가

- 아이폰(Safari): 공유 버튼 → **홈 화면에 추가**
- 안드로이드(Chrome): ⋮ 메뉴 → **홈 화면에 추가** 또는 **앱 설치**

홈 화면에는 별 아이콘과 "별 통장" 이름으로 보이고, 주소창 없이 앱처럼 열린다.

## Vercel 배포

- GitHub 저장소를 Vercel에 연결한다. main 브랜치 = 운영, PR = 프리뷰 배포.
- Vercel Marketplace의 Neon 연동을 켜면 `DATABASE_URL`이 들어가고, PR마다 DB 브랜치가 생긴다.
- `SESSION_SECRET`, `SIGNUP_CODE`는 Vercel 프로젝트 환경 변수에 직접 넣는다.
- 스키마를 바꾸면 `npm run db:generate`로 마이그레이션을 만들고 커밋한다.

## 구조

```
app/
  page.tsx, signup/        로그인(닉네임 + 숫자 키패드), 부모 가입
  kid/                     아이 화면 (홈 · 별 받기 · 상점 · 통장)
  admin/                   관리자 화면 (홈 · 가족 · 적립 규칙 · 상품 · 주문)
  actions/                 서버 액션 (auth, family, catalog)
lib/
  auth/                    인증 모듈. 정식 인증으로 바꿀 때 이 폴더만 교체
  db/                      Drizzle 스키마, Neon 클라이언트
  ledger.ts                별 원장: 잔액을 바꾸는 모든 일 (트랜잭션)
  queries.ts               조회 함수
  catalog.ts               장소·상품 아이콘 목록, 새 가족용 예시 규칙·상품
proxy.ts                   로그인·역할별 화면 분기 (Next.js 16의 middleware)
drizzle/                   SQL 마이그레이션
tests/                     원장 테스트 (`npm test`, PGlite로 실제 Postgres 엔진에서 실행)
```

## 보안 메모

- 비밀번호는 bcrypt 해시로 저장. 같은 닉네임으로 5번 틀리면 10분 잠금.
- 세션은 서명된 httpOnly 쿠키(JWT, 30일).
- `proxy.ts`는 화면 분기만 하고, 모든 서버 액션·페이지에서 `requireRole`로 권한을 다시 확인한다.
- 모든 조회·변경은 세션의 가족 id로 범위를 제한한다.
- 별 잔액은 DB 제약(`balance >= 0`)으로 음수가 될 수 없다.
