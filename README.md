GraphQL Security Lab — T-BAG
Corey Ball의 『Hacking APIs』 14장(한국어판 319–344쪽)을 바탕으로 한 독립적인 로컬 보안 실습이다. GraphQL 문법 강의가 아니라 객체/필드 접근 제어, PostgreSQL RLS 및 안전한 입력 처리를 비교한다.
로컬 실습 전용. API와 DB 포트는 loopback에만 바인딩한다. 실제 계정, 실제 데이터, 외부 서버를 사용하지 않는다. baseline의 객체 접근 제어 실패는 고정된 가상 데이터에서 재현되며, 명령어 주입은 시뮬레이션이다. 임의 OS 명령을 실행하거나 파일을 읽지 않는다. 운영 환경 배포용이 아니다.

기술 구성
Node.js 22 이상(최신 보안 패치 권장), NestJS 11, GraphQL integration 13.4, Apollo Server 5, PostgreSQL 17, node-postgres. 버전 범위는 package.json에 명시했다. 최신 메이저를 무조건 사용하는 대신 호환 가능한 조합을 선택했다. 실습에 사용된 package-lock.json 기준 의존성 버전은 아래와 같다. 최신 버전이라는 의미는 아니며, 동일한 환경 재현을 위해 lockfile을 함께 관리한다.
패키지	Lockfile 버전
@nestjs/core	11.2.12
@nestjs/graphql / @nestjs/apollo	13.4.5
@apollo/server	5.5.4
graphql	16.15.0
@nestjs/jwt	11.0.2
pg	8.23.1
typescript	5.9.3


PostgreSQL은 Compose에서 postgres:17-alpine을 사용한다. 실제 Node.js 및 PostgreSQL 패치 버전은 별도 확인이 필요하다. Lockfile에는 Apollo Server 5 및 일부 전이 의존성의 deprecation 표시가 있으므로 배포 전 유지보수 상태와 npm audit 결과를 확인한다.
실행 (Windows PowerShell / VS Code)
node -v
npm -v
docker compose version
Copy-Item .env.example .env
npm ci
docker compose up -d --wait
npm run lab:baseline
macOS/Linux는 cp .env.example .env 사용. http://127.0.0.1:3000/health에서 모드 확인. GraphQL endpoint는 /graphql, 로그인은 /auth/login이다. IDE landing page는 두 모드에서 비활성화했다. VS Code REST Client의 docs/requests.http 또는 Burp Repeater/Postman을 사용한다. baseline 테스트 후 Ctrl+C로 종료하고 npm run lab:secure 실행, 다시 로그인한다. JWT 비밀값을 지정하지 않으면 재시작 시 변경된다.
사용자	실습용 비밀번호	역할
alice	alice-lab-password	USER
bob	bob-lab-password	USER
admin	admin-lab-password	ADMIN


테스트
Docker DB가 실행 중일 때 다른 터미널에서 다음을 실행한다. E2E는 임시 포트 3101/3102를 사용한다. E2E와 RLS 스크립트는 실제 응답을 evidence/e2e.json, evidence/rls.json에 각각 저장한다. JWT 및 로그인 비밀번호는 해당 스크립트의 결과 JSON에 기록하지 않는다. 실패 중에도 일부 결과 파일이 생성될 수 있으므로 종료 코드와 PASS 출력도 확인한다.
npm test
npm run test:rls
npm run test:e2e
npm ls --depth=0
E2E 실행 결과 (2026-12-12, KST)
Windows PowerShell에서 npm run test:e2e 실행 로그를 확인했다. TypeScript 빌드가 완료되었고, 두 모드에서 각각 10개 요청 시나리오가 실행되어 [PASS] baseline, [PASS] secure가 출력되었다.
검증 항목	Baseline 관측 결과	Secure 관측 결과
스키마 인트로스펙션	HTTP 200, Query 이름 반환	HTTP 400, INTROSPECTION_DISABLED
Alice → 본인 비공개 객체	객체 및 메타데이터 반환	객체 반환, 민감 필드 null
Alice → Bob 비공개 객체	Bob 객체 반환	paste: null
Bob → Alice 비공개 객체	Alice 객체 반환	paste: null
일반 사용자 → Bob 공개 객체	객체 및 메타데이터 반환	객체 반환, 민감 필드 null
관리자 → Bob 비공개 객체	메타데이터 반환	메타데이터 반환
인증 없음	HTTP 200, UNAUTHENTICATED	동일
유효하지 않은 JWT	HTTP 200, UNAUTHENTICATED	동일
정상 import	SIMULATED_IMPORT	LOCAL_FIXTURE_OK
비정상 import	SIMULATED_UNINTENDED_ACTION	HTTP 200, BAD_USER_INPUT


E2E: 20개 요청 시나리오 통과 (10개 × 2 모드). 이는 모든 보안 위협에 대한 검증을 의미하지 않는다. Baseline은 DB RLS를 끄지 않고 가상 객체를 반환하는 모델이며 Secure는 실제 SQL과 RLS를 사용한다. 따라서 동일한 DB 접근 경로에서 정책만 변경한 실험은 아니다.
독립 RLS 및 단위 테스트
test/rls.mjs에는 실행 역할이 lab_app이고 superuser 및 BYPASSRLS가 아니며 RLS가 활성화되었는지 확인하는 assertion과 아래 다섯 시나리오가 있다. 다음 표는 기대값이며 별도 실행 로그가 아직 확인되지 않았다.
컨텍스트	예상 조회 행
Alice	Alice private, Bob public
Alice 트랜잭션 종료 후	Bob public
Bob	Bob private, Bob public
Admin	Alice private, Bob private, Bob public
Admin 트랜잭션 종료 후	Bob public


단위 테스트 3개(객체 소유권, 관리자 전용 필드, import 경로 허용 목록 및 경계 모델)도 작성되어 있다. 사용자 환경의 독립 실행 결과는 별도 확인한다.
핵심 구현 위치
- src/pastes/pastes.service.ts: 객체 접근 제어, 민감한 필드 접근 제어
- src/pastes/pastes.repository.ts: 매개변수화된 SQL 및 소유권 조건
- src/database/database.service.ts: 트랜잭션 단위 사용자 컨텍스트
- migrations/003_roles_rls.sql: 최소 권한의 실행 역할, RLS 정책
- src/import/import.policy.ts: 명령/데이터 경계 위반 모형 및 허용 목록
- src/import/import.service.ts: 고정 로컬 HTTP 리소스 사용(셸 미사용)
RLS의 custom GUC는 신뢰할 수 있는 애플리케이션이 설정한다는 전제에 의존한다. SQL 실행 권한 자체를 얻은 공격자에 대한 독립 인증 수단이 아니다. 현재 역할은 조회만 허용하며 쓰기 정책은 실습 범위에 포함하지 않는다. ADMIN은 실습상 모든 paste에 접근할 수 있다. password_hash는 GraphQL 모델에 포함하지 않는다. 필드 접근 제어는 서비스에서 수행하며 RLS는 행 접근만 제한한다.
초기화 및 종료
docker compose down
기존 실습 데이터까지 삭제하고 초기 SQL을 다시 실행하려면 이 실습 전용 데이터 삭제임을 확인한 후 docker compose down -v와 docker compose up -d --wait를 실행한다. PostgreSQL 초기화 SQL은 빈 볼륨에서만 자동 실행된다.
참고 자료
- Corey Ball, Hacking APIs, Chapter 14 (319–344쪽).
- https://graphql.org/learn/security/
- https://graphql.org/learn/authorization/
- https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/
- https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/
- https://docs.nestjs.com/graphql/other-features
- https://www.postgresql.org/docs/17/ddl-rowsecurity.html
- https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html
검증 범위 및 한계
- 확인 완료: 사용자 로컬 환경의 TypeScript 빌드, Baseline/Secure E2E 각각 PASS.
- 별도 확인 필요: 사용자 환경의 npm test, npm run test:rls 종료 결과와 원본 JSON, 런타임 및 DB 패치 버전, 의존성 보안 점검.
- 명령어 주입은 문자열 기반 교육용 모델이며 실제 셸 실행, RCE 또는 시스템 파일 접근을 검증하지 않는다.
- 읽기 경로 중심 실습이다. 쓰기 권한, 모든 GraphQL 접근 경로, 서비스 거부 및 운영 환경 보안 전체를 검증한 것은 아니다.
- 공개 저장소로 전환하기 전 .env, 실제 자격 증명, 토큰, 민감한 로그가 현재 파일과 Git 이력에 포함되지 않았는지 점검한다. 이 프로젝트를 외부에 배포하지 않는다.