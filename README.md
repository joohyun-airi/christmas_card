# 크리스마스 롤링페이퍼

비밀 링크를 받은 팀원들이 이름/닉네임으로 크리스마스 인사말을 남기는 롤링페이퍼.
PRD: https://claude.ai/artifact/ULpD1GP3n5ZamWPRQ8M1Hh

## 로컬 실행

```bash
npm install
npm run dev
```

Redis 환경 변수가 없으면 개발 서버는 메모리 저장소를 쓴다(서버를 재시작하면 데이터가 사라짐).
실제 Upstash Redis로 테스트하려면 `vercel env pull .env.local`.

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/lib/schema.ts` | 입력 스키마(zod), 길이 제한, 색·글꼴·스티커 목록, 공개 타입 |
| `src/lib/cards.ts` | 카드·메모 로직, 권한 확인, 빈 자리 자동 배치 |
| `src/lib/store.ts` | Upstash Redis / 메모리 저장소 |
| `src/lib/ratelimit.ts` | IP 해시 기준 속도 제한 |
| `src/app/api/cards/**` | API Route Handlers |

## API

| 메서드·경로 | 인증 | 설명 |
| --- | --- | --- |
| `POST /api/cards` | — | 카드 생성 → `card`, `adminKey` (한 번만 반환) |
| `GET /api/cards/{id}` | 선택 `X-Admin-Key` | 카드 + 메모 + `ver` + `isAdmin` |
| `GET /api/cards/{id}/ver` | — | 폴링용 버전 숫자 |
| `PATCH /api/cards/{id}` | `X-Admin-Key` | 제목·받는 대상·표지 문구·`locked` |
| `POST /api/cards/{id}/notes` | — | 메모 작성 → `note`, `editToken`. 위치를 빼면 빈 자리에 자동 배치 |
| `PATCH /api/cards/{id}/notes/{noteId}` | `X-Edit-Token` (전체) 또는 `X-Admin-Key` (위치만) | 메모 수정 |
| `DELETE /api/cards/{id}/notes/{noteId}` | `X-Edit-Token` 또는 `X-Admin-Key` | 메모 삭제 |

마감(`locked`)된 카드는 관리자만 메모를 옮기거나 지울 수 있다.

## 배포 (Vercel)

서버 함수는 서울 리전(`icn1`, `vercel.json`)에서 돈다. 운영 환경에는 Redis가 꼭 있어야 한다(없으면 카드 만들기가 500으로 막힌다).

1. **프로젝트 만들기:** 둘 중 하나.
   - CLI: `npx vercel login` → 이 폴더에서 `npx vercel link` (새 프로젝트 생성).
   - GitHub: 저장소에 올린 뒤 Vercel에서 Import.
2. **Redis 연결:** Vercel 프로젝트 → Storage → Upstash for Redis 만들기 → 프로젝트에 연결. `KV_REST_API_URL`, `KV_REST_API_TOKEN`이 자동으로 들어간다. 지역은 서울에서 가까운 곳(도쿄 등)을 고른다.
3. **(선택) 도메인:** 직접 도메인을 붙이면 `NEXT_PUBLIC_SITE_URL`에 그 주소를 넣는다. 없으면 Vercel 운영 주소가 링크 미리보기에 쓰인다.
4. **운영 배포:** CLI는 `npx vercel deploy --prod`, GitHub는 기본 브랜치에 푸시.
5. **배포 뒤 점검:** 카드 만들기 → 다른 브라우저(시크릿 창)에서 공유 링크로 메모 쓰기 → 관리자 링크로 마감/해제 → 메신저에 링크를 붙여 미리보기 이미지 확인.

### 운영 메모

- 카드와 메모는 만든 날로부터 90일 뒤 Redis에서 자동 삭제된다(`src/lib/cards.ts`의 `RETENTION_DAYS`).
- 속도 제한(IP 단위): 카드 만들기 1시간 20개, 메모 쓰기 1분 60개, 수정·삭제 1분 600회(`src/lib/ratelimit.ts`). 사무실처럼 수십 명이 한 IP로 나가도 동시에 쓸 수 있게 넉넉히 잡았다. 메모 폭주는 카드당 200개 상한이 함께 막는다.
- 검색 차단: `robots.txt` 전체 금지 + 모든 응답에 `X-Robots-Tag: noindex`. 링크를 아는 사람은 누구나 볼 수 있으므로 링크 관리가 곧 접근 관리다.
- Vercel Hobby(무료)는 개인·비상업용이다. 회사 업무로 쓰면 Pro 플랜이 필요할 수 있다.
