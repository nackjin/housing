# 작업 방식 지침 (good1004.kr / housing 프로젝트)

## 0. 구조
- 폴더: `C:\Users\USER\Documents\2026\01_주거복지문화`
- `website`(프론트엔드, Vite) / `server`(백엔드) / `scripts`(배포 스크립트)
- 경로에 한글이 있어 빌드가 조용히 이상해질 수 있음 (5번)

## 1. 배포 경로 두 가지
- GitHub `main` 푸시 → Vercel(프론트)·Render(백엔드) 자동배포.
  - 코드 수정 후 바로 `git add` → `git commit` → `git push origin main` (묻지 않음).
  - 파일 삭제·강제 푸시 등 되돌리기 어려운 작업은 먼저 확인.
- 자체 서버(FTP, `1004.kcondo.or.kr`)는 별도 수동 업로드 (3번).
- "코드 수정"과 "화면 반영"은 ① GitHub push ② FTP 업로드 둘 다 챙길 것.

## 2. 일하는 순서
- 여러 요청은 바로 고치지 말고 정리해서 되묻기. "진행해줘/고쳐줘/지금 해줘" 같은 명확한 지시가 있을 때 수정.
- 일상 작업(파일 수정, 빌드, push)은 묻지 않고 진행. 파일 삭제·강제 푸시·결제/계정/비밀번호 관련은 먼저 확인.
- 수정 후 빌드 통과 직접 확인, 화면 변경은 `npm run dev` 미리보기로 눈으로 확인. 못 했으면 솔직히 말하기.

## 3. 빌드와 업로드
1. `cd website`
2. 매번 캐시 삭제 후 빌드: `node_modules\.vite`, `dist` 삭제 → `npm run build` (종료 코드로 성공 확인)
3. `cd ..` → `powershell -File scripts\sync-dist.ps1` → `good1004-frontend-build` 폴더에 정리됨 (폴더 날짜가 과거로 보여도 무시, 내용만 맞으면 됨)
4. 업로드 안내 규칙:
   - 이번에 실제로 바뀐 파일만, 스크립트의 `New files / Changed files` 기준 바이트 크기와 함께.
   - `index.html`, `web.config`는 맨 마지막에 (새 assets가 먼저 있어야 함).
   - 서버의 옛 파일은 "며칠 뒤에 지우세요"로 안내.
   - 다시 빌드하면 해시 파일명이 바뀜 → 이전 목록은 폐기한다고 분명히 말하기.
5. 업로드 후 주소 끝에 `?v=숫자` 또는 Ctrl+F5 두 번으로 캐시 피해서 확인하라고 안내.

## 4. 내용 다루기
- 날짜·수상자명·금액 등은 사용자가 준 자료(`01 문화대상` 등)와 대조. 모르는 정보는 지어내지 말고 비우거나 질문.
- 사진·명단·개인정보를 공개 화면에 올릴 때는 사용 동의 여부를 한 줄로 확인.

## 5. 알려진 함정
- **한글 경로 빌드 문제**: 빌드가 에러 없이 옛 내용을 재사용하거나 조용히 죽음(exit 127). 빌드 전 `node_modules\.vite`·`dist` 삭제. 그래도 이상하면 `subst X: "C:\Users\USER\Documents\2026\01_주거복지문화"` 후 `X:\website`에서 빌드, 끝나면 `subst X: /D`.
- **개인정보 파일 절대 금지**: `server\data\users.json`, `server\data\donations.json` (실제 회원 정보). git·업로드 목록에 넣지 말 것 (.gitignore 처리됨). 과거 히스토리를 재작성해 제거했으므로 옛 클론에서 푸시 금지.
- **옛 복사본 주의**: `good1004-frontend-build.zip`, `good1004-frontend-build_20261103.zip` 등은 쓰지 말고 `website\dist` → `good1004-frontend-build`(새 빌드)만 사용.
- **삭제는 숨김**: Firestore 규칙상 게시물/댓글 `delete`가 막혀 있어 "삭제"는 `deleted: true` 표시 후 숨김. 완전 삭제는 Firebase 콘솔에서 직접.
- **미리보기 포트 충돌**: `kcondo-center` 개발 서버와 5173/5174가 겹칠 수 있음. 화면 제목이 "주거복지문화운동본부"인지 확인.

## 6. 보고 방식
- 한국어로 짧고 구체적으로: 바꾼 것 / 확인한 것·못 한 것 / 사용자가 할 일(업로드 목록) 구분.
- 결정이 필요하면 추천안 하나와 이유를 먼저.
- 다음에도 필요한 결정·함정은 이 `CLAUDE.md`에 추가.

## 7. 설문조사 시스템 (`website/src/survey`, `survey-api`)
- 저장은 **자체 서버**에 한다(2026-12-27 사용자 결정, 설문에는 Firebase를 쓰지 않음). 공지·갤러리·댓글은 기존대로 Firebase.
- 주소: 참여 `/survey/2026-9`(연도-회차), 진행 중 설문 자동 이동 `/survey`, 관리 `/admin/survey`, 보고서 `/admin/survey/2026-9/report`. Vercel 주소로 들어오면 `https://good1004.aptjob.net`으로 보낸다.
- 서버: `survey-api/index.js` + `web.config`를 FTP로 사이트의 `/api` 폴더에 올린다(IIS + iisnode, npm 패키지 없음). Render 서버와 무관.
- 자료: 서버의 `/api/data/surveys/{연도-회차}`에 응답 1건당 파일 1개. **`/api/data`는 실제 응답이므로 덮어쓰거나 지우지 말 것.** git·업로드 목록에도 넣지 말 것. 백업은 FTP로 이 폴더를 내려받는다.
- 관리자: 처음 접속할 때 `/api/data/setup-code.txt`의 확인번호로 만든다. 비밀번호를 잊으면 `/api/data/admin.json`을 지우고 다시 만든다(응답은 그대로 남음).
- 공개한 설문은 문항·성과지표 목표를 바꿀 수 없고, 응답은 관리자도 수정·삭제 불가(사유를 남기고 제외만 가능). 응답 생성·수치 보정 기능은 넣지 말 것.
- 개발: `npm run dev:survey-api`(포트 3010) + `npm run dev`. 시험은 `npm test`(임시 폴더에서 실행).
- 화면이 여러 파일로 나뉘어 빌드되므로 FTP 업로드 때 `assets`의 새 파일을 하나도 빠뜨리면 안 됨.
