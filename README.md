# GraphQL Security Lab — T-BAG

Corey Ball의 『Hacking APIs』 14장(한국어판 319–344쪽)을 바탕으로 한 독립적인 로컬 보안 실습이다. GraphQL 문법 강의가 아니라 객체/필드 접근 제어, PostgreSQL RLS 및 안전한 입력 처리를 비교한다.

> 로컬 실습 전용. API와 DB 포트는 loopback에만 바인딩한다. 실제 계정, 실제 데이터, 외부 서버를 사용하지 않는다. `baseline`의 객체 접근 제어 실패는 고정된 가상 데이터에서 재현되며, 명령어 주입은 **시뮬레이션**이다. 임의 OS 명령을 실행하거나 파일을 읽지 않는다. 운영 환경 배포용이 아니다.

## 기술 구성

Node.js 22 이상(최신 보안 패치 권장), NestJS 11, GraphQL integration 13.4, Apollo Server 5, PostgreSQL 17, node-postgres. 버전 범위는 package.json에 명시했다. 최신 메이저를 무조건 사용하는 대신 호환 가능한 조합을 선택했다. 이 배포본에는 npm lockfile이 없다. 최초 설치 후 생성된 package-lock.json과 `npm ls --depth=0` 결과를 보관한다.

## 실행 (Windows PowerShell / VS Code)

```powershell
node -v
npm -v
docker compose version
Copy-Item .env.example .env
npm install
docker compose up -d --wait
npm run lab:baseline
```

macOS/Linux는 `cp .env.example .env` 사용. `http://127.0.0.1:3000/health`에서 모드 확인. GraphQL endpoint는 `/graphql`, 로그인은 `/auth/login`이다. IDE landing page는 두 모드에서 비활성화했다. VS Code REST Client의 `docs/requests.http` 또는 Burp Repeater/Postman을 사용한다. `baseline` 테스트 후 Ctrl+C로 종료하고 `npm run lab:secure` 실행, 다시 로그인한다. JWT 비밀값을 지정하지 않으면 재시작 시 변경된다.

| 사용자 | 실습용 비밀번호 | 역할 |
|---|---|---|
| alice | alice-lab-password | USER |
| bob | bob-lab-password | USER |
| admin | admin-lab-password | ADMIN |

## 테스트

Docker DB가 실행 중일 때 다른 터미널에서 다음을 실행한다. E2E는 임시 포트 3101/3102를 사용한다. 실제 결과를 evidence/에 저장한다. 토큰과 비밀번호는 저장하지 않는다.

```powershell
npm test
npm run test:rls
npm run test:e2e
npm ls --depth=0
```

| 검증 | baseline 예상 | secure 예상 |
|---|---|---|
| 스키마 인트로스펙션 | 허용 | 제한 |
| Alice → Bob 비공개 객체 | 가상 데이터 반환 | null |
| Alice → Bob 공개 객체 | 허용 | 허용 |
| 일반 사용자 → 민감한 필드 | 가상 값 반환 | null |
| 관리자 → 민감한 필드 | 허용 | 허용 |
| 인증 없음 | 거부 | 거부 |
| 정상 import | 모형 응답 | 로컬 HTTP 응답 |
| 비정상 import | 모형의 경계 위반 표시 | BAD_USER_INPUT |
| RLS 단독 검사 | 동일한 DB 정책(별도 테스트) | 사용자별 행 분리 |

이 표는 예상값이며 실행 결과가 아니다. `baseline`은 DB RLS를 끄지 않고 고정된 가상 데이터로 접근 제어 실패를 나타낸다. secure 모드는 실제 SQL ownership predicate와 RLS를 사용한다. 따라서 두 모드의 DB 동작 자체가 완전히 동일한 환경은 아니다. `test:rls`는 서비스 계층 조건 없이 DB 정책을 직접 검증한다.

## 핵심 구현 위치

- `src/pastes/pastes.service.ts`: 객체 접근 제어, 민감한 필드 접근 제어
- `src/pastes/pastes.repository.ts`: 매개변수화된 SQL 및 소유권 조건
- `src/database/database.service.ts`: 트랜잭션 단위 사용자 컨텍스트
- `migrations/003_roles_rls.sql`: 최소 권한의 실행 역할, RLS 정책
- `src/import/import.policy.ts`: 명령/데이터 경계 위반 모형 및 허용 목록
- `src/import/import.service.ts`: 고정 로컬 HTTP 리소스 사용(셸 미사용)

RLS의 custom GUC는 신뢰할 수 있는 애플리케이션이 설정한다는 전제에 의존한다. SQL 실행 권한 자체를 얻은 공격자에 대한 독립 인증 수단이 아니다. 현재 역할은 조회만 허용하며 쓰기 정책은 실습 범위에 포함하지 않는다. ADMIN은 실습상 모든 paste에 접근할 수 있다. `password_hash`는 GraphQL 모델에 포함하지 않는다. 필드 접근 제어는 서비스에서 수행하며 RLS는 행 접근만 제한한다.

## 초기화 및 종료

```powershell
docker compose down
```

기존 실습 데이터까지 삭제하고 초기 SQL을 다시 실행하려면 **이 실습 전용 데이터 삭제임을 확인한 후** `docker compose down -v`와 `docker compose up -d --wait`를 실행한다. PostgreSQL 초기화 SQL은 빈 볼륨에서만 자동 실행된다.

## 참고 자료

- Corey Ball, Hacking APIs, Chapter 14 (319–344쪽).
- https://graphql.org/learn/security/
- https://graphql.org/learn/authorization/
- https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/
- https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/
- https://docs.nestjs.com/graphql/other-features
- https://www.postgresql.org/docs/17/ddl-rowsecurity.html
- https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html

## 검증 상태

작성 환경에 npm registry 접근 및 Docker 실행 환경이 없어 의존성 설치, 실제 NestJS 빌드, PostgreSQL E2E 테스트는 수행하지 못했다. 로컬 환경에서 위 명령을 실행하여 검증해야 한다. 명령어 주입 모형의 출력은 실제 명령 실행 증거로 발표하지 않는다.
