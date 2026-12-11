# Medium 게시글 증거 수집 가이드

하나의 게시글에서 다섯 가지 주제를 다룬다. 결과를 미리 단정하지 않고 실제 테스트 결과를 기록한다.

| 번호 | 주제 | 캡처할 증거 |
|---|---|---|
| 01 | 실습 환경 | node -v, npm ls --depth=0, docker compose ps |
| 02 | 인트로스펙션 | 동일 요청의 baseline/secure 응답 |
| 03 | BOLA | Alice 로그인 상태에서 가상 Bob private 응답 비교 |
| 04 | 필드 접근 제어 | 공개 paste의 ipAddress/userAgent 일반 사용자 vs 관리자 비교 |
| 05 | NestJS·PostgreSQL | repository SQL, RLS policy, test:rls 결과 |
| 06 | 명령어 주입 | 경계 위반 시뮬레이션과 안전한 HTTP client 검증 비교 |
| 07 | 회귀 테스트 | npm test 및 npm run test:e2e 결과 |

스크린샷 이름: `01-environment.png`, `02-introspection-baseline.png`, `02-introspection-secure.png` 등. 캡처 시 Authorization 헤더, JWT, 비밀번호를 가린다. HTTP status뿐 아니라 GraphQL data/errors를 기록한다. Baseline의 가상 데이터와 명령어 주입 시뮬레이션은 명확하게 표시한다. 실제 OS 명령 실행 증거로 설명하지 않는다. 원본 책 이미지 대신 자체 실습 캡처와 출처를 사용한다.

논문식 구성: 취약점 개요 → 발생 원인 → 관찰 결과 → 대응 구현 → 회귀 테스트 → 한계. 인트로스펙션은 표준 기능이며 자체로 취약점이라고 단정하지 않는다. RLS는 열 단위 접근 제어가 아니며 별도 필드 정책이 필요하다.
