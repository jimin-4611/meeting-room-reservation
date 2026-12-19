# 회의실 예약 서비스 설계서

사용 기술, 기능 설계, 데이터베이스 설계, API 설계를 정리한 문서입니다.

## 1. 사용 기술

| 구분 | 기술 | 용도 |
|---|---|---|
| 언어 / 프레임워크 | Java 21, Spring Boot 3.5.16 | REST API 서버 |
| 빌드 도구 | Gradle (Groovy) | 의존성 관리와 빌드, Gradle Wrapper 포함 |
| 데이터 접근 | Spring Data JPA | 엔티티 매핑, 비관적 잠금(`@Lock`) |
| 데이터베이스 | MySQL 8 (Docker) | `docker-compose.yml`로 실행 |
| 화면 | React | 예약 현황, 등록, 취소 화면 |
| 암호화 | Spring Security Crypto | 예약 비밀번호 BCrypt 해시 (보안 필터는 사용하지 않음) |
| 테스트 | JUnit 5 | 검증 규칙, API, 동시 예약 테스트 |
| 부하 테스트 | k6 | 같은 회의실, 같은 시간 예약 20건 동시 요청 |

**Redis를 쓰지 않는 이유.** 예약 데이터의 기준은 MySQL 한 곳입니다. 겹침 검사와 저장을 같은 트랜잭션 안에서 처리하는 것이 정합성을 가장 확실하게 보장합니다. Redis 잠금을 추가하면 관리할 시스템과 실패 경우(Redis 장애, 잠금 만료)가 늘어납니다. 회의실 예약은 한 회의실에 요청이 대량으로 몰리는 서비스가 아니므로 DB 잠금으로 충분합니다.

## 2. 기능 설계

### 2.1 기능 목록

| 번호 | 기능 | 설명 |
|---|---|---|
| F1 | 회의실 목록 조회 | 전체 회의실 목록을 조회합니다. |
| F2 | 예약 등록 | 회의실, 날짜, 시작·종료 시간, 예약자, 예약 비밀번호를 입력해 예약합니다. |
| F3 | 예약 조회 | 날짜별(전체 회의실) 또는 회의실별로 예약을 조회합니다. |
| F4 | 예약 취소 | 예약 비밀번호가 일치하면 예약 상태를 취소로 바꿉니다. 행은 삭제하지 않습니다. 이미 종료된 예약은 취소할 수 없습니다. |
| F5 | 겹치는 예약 방지 | 같은 회의실, 겹치는 시간의 예약은 등록되지 않습니다. |

### 2.2 범위

- **회원가입·로그인:** 만들지 않습니다. 예약자는 이름 문자열로 입력받고, 취소 권한은 예약 비밀번호로 확인합니다.
- **회의실 등록:** 만들지 않습니다. 회의실은 `data.sql` 초기 데이터로 넣습니다. 1층~10층에 층마다 01호~10호, 모두 100개(회의실 101호 ~ 회의실 1010호)입니다. 수용 인원은 01~04호 4명, 05~07호 6명, 08~09호 10명, 10호 20명입니다. `data.sql`은 재귀 CTE로 100개를 만들어 한 문장으로 넣습니다.
- **실시간 반영:** 소켓은 쓰지 않습니다. 예약 등록·취소 후와 예약 실패(409) 시 목록을 다시 조회합니다.

### 2.3 예약 등록 검증 규칙

| 항목 | 규칙 |
|---|---|
| 시간 단위 | 시작·종료 시간은 30분 단위 (`HH:00`, `HH:30`) |
| 이용 가능 시간 | 09:00 이후 시작, 18:00까지 종료 |
| 예약 길이 | 시작 < 종료, 최소 30분, 최대 4시간 |
| 날짜 | 지난 날짜는 불가. 오늘이면 현재 시각 이후에 시작하는 예약만 가능 |
| 예약자 | 필수, 1~50자 |
| 예약 비밀번호 | 필수, 숫자 4자리. BCrypt 해시로 저장하고 응답에는 포함하지 않음 |
| 회의실 | 존재하는 회의실이어야 함 |

시간 단위, 이용 가능 시간, 예약 길이를 어기면 `INVALID_TIME`, 지난 날짜·시간이면 `PAST_TIME`으로 응답합니다. 둘 다 400입니다. 화면은 이 코드를 보고 시간을 다시 고르게 합니다. 메시지 문구로 판단하지 않게 하려고 나눴습니다. 그 밖의 입력 오류(필수 값 누락, 형식 오류, 예약자·비밀번호 규칙)는 `INVALID_REQUEST`입니다.

### 2.4 겹치는 예약 판정

같은 회의실, 같은 날짜의 예약 상태(`RESERVED`) 예약 중 아래 조건을 만족하는 것이 있으면 겹치는 예약입니다. 종료 시각은 포함하지 않으므로 10:00~11:00과 11:00~12:00은 둘 다 예약할 수 있습니다. 취소된 예약은 겹침 검사에서 빠지므로, 취소된 시간대는 다시 예약할 수 있습니다.

```
기존.start_time < 새.end_time  AND  기존.end_time > 새.start_time
```

### 2.5 동시 요청 처리 (데이터베이스 비관적 잠금)

예약 등록은 하나의 트랜잭션에서 아래 순서로 처리합니다. 회의실 행을 잠그기 때문에 같은 회의실 요청은 차례로 처리되고, 다른 회의실 요청은 서로 막지 않습니다.

1. 회의실 행을 잠급니다: `SELECT * FROM room WHERE id = ? FOR UPDATE`
2. 겹치는 예약이 있는지 조회합니다.
3. 겹치면 409 Conflict를 반환하고, 없으면 예약을 저장합니다.
4. 트랜잭션을 커밋해 잠금을 해제합니다.

**예약 행이 아니라 회의실 행을 잠그는 이유.** 아직 예약이 없는 시간대는 잠글 예약 행이 없습니다. 그래서 동시에 들어온 요청이 모두 "겹침 없음"으로 통과할 수 있습니다. 회의실 행은 항상 존재하므로 확실하게 순서를 세울 수 있습니다.

**구현 세부 사항**

- **격리 수준:** 예약 등록 트랜잭션은 `READ COMMITTED`로 실행합니다. MySQL 기본값인 `REPEATABLE READ`에서는 잠금을 기다리기 전에 조회한 스냅샷이 남아 있으면, 앞 요청이 커밋한 예약이 겹침 검사에서 보이지 않을 수 있습니다. `READ COMMITTED`에서는 잠금을 얻은 뒤의 조회가 항상 최신 커밋을 봅니다.
- **비밀번호 해시 위치:** BCrypt 해시는 계산에 시간이 걸리므로 회의실 잠금을 얻기 전에 계산합니다. 잠금을 쥐고 있는 시간을 줄이기 위해서입니다.
- **잠금 대기 시간:** 3초로 제한합니다(`innodb_lock_wait_timeout=3`). MySQL은 JPA의 잠금 대기 시간 힌트를 지원하지 않아서 DB 연결 설정으로 지정합니다. 3초 안에 잠금을 얻지 못하면 503 `LOCK_TIMEOUT`으로 응답합니다.

### 2.6 동시 예약 부하 테스트 (k6)

- 같은 회의실, 날짜, 시간의 예약 요청 20건을 동시에 보냅니다(`per-vu-iterations`, VU 20개, 각 1회).
- 기대 결과는 201 Created 1건, 409 Conflict 19건입니다.
- k6 실행 로그와 DB 조회 결과(해당 시간 예약 1건)를 README에 첨부합니다.

### 2.7 화면 구성

- **예약 현황(메인):** 날짜를 고르면 회의실 × 시간(09~18시, 30분 칸) 표에 예약을 보여 줍니다.
- **예약 등록:** 빈 칸을 누르거나 등록 버튼으로 입력창을 엽니다. 시작·종료는 30분 단위 선택 상자로, 예약 비밀번호는 숫자 4자리로 입력합니다.
- **회의실별 조회:** 회의실을 고르면 해당 회의실의 예약 목록을 보여 줍니다.
- **예약 취소:** 예약 칸이나 목록에서 취소 버튼을 누르고 예약 비밀번호를 입력하면 취소됩니다.

## 3. 데이터베이스 설계

표는 `backend/src/main/resources/schema.sql`로 만들고, JPA는 `ddl-auto: validate`로 엔티티와 표가 일치하는지만 검사합니다.

### 3.1 관계

```
room (1) ──< reservation (N)
```

회의실 하나에 여러 예약이 연결됩니다. `reservation.room_id`가 `room.id`를 참조합니다.

### 3.2 room (회의실)

| 항목 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 회의실 ID |
| name | VARCHAR(50) | NOT NULL, UNIQUE | 회의실 이름 |
| capacity | INT | NOT NULL | 수용 인원 |
| location | VARCHAR(100) | NULL | 위치 (예: 3층) |
| created_at | DATETIME | NOT NULL, 기본값 현재 시각 | 생성 일시 |

### 3.3 reservation (예약)

| 항목 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 예약 ID |
| room_id | BIGINT | FK, NOT NULL | room.id 참조 |
| reservation_date | DATE | NOT NULL | 예약 날짜 |
| start_time | TIME | NOT NULL | 시작 시간 |
| end_time | TIME | NOT NULL | 종료 시간 |
| reserver_name | VARCHAR(50) | NOT NULL | 예약자 |
| password_hash | VARCHAR(100) | NOT NULL | 예약 비밀번호 해시 (BCrypt) |
| status | VARCHAR(20) | NOT NULL | RESERVED / CANCELED |
| created_at | DATETIME | NOT NULL, 기본값 현재 시각 | 예약 일시 |
| canceled_at | DATETIME | NULL | 취소 일시 |

### 3.4 인덱스와 제약

- `idx_reservation_room_date (room_id, reservation_date)`: 겹침 검사와 회의실별 조회
- `idx_reservation_date (reservation_date)`: 날짜별 조회
- `ck_reservation_time CHECK (start_time < end_time)`: 시간 순서를 DB에서도 보장
- `ck_reservation_status CHECK (status IN ('RESERVED', 'CANCELED'))`: 상태 값을 DB에서도 제한
- `uk_room_name UNIQUE (name)`: 회의실 이름 중복 방지. `data.sql`의 `INSERT IGNORE`가 이 제약으로 중복 입력을 막습니다.
- 시간대는 Asia/Seoul로 통일합니다.

## 4. API 설계

| 메서드 | 경로 | 기능 | 설명 |
|---|---|---|---|
| GET | `/api/rooms` | F1 | 회의실 목록 조회 |
| POST | `/api/reservations` | F2, F5 | 예약 등록 |
| GET | `/api/reservations?date=` | F3 | 날짜별 예약 조회 (전체 회의실) |
| GET | `/api/reservations?roomId=&date=` | F3 | 회의실별 예약 조회 (`date`는 선택) |
| GET | `/api/reservations?from=&roomId=` | F3 | 기간 조회: `from` 날짜부터 이후 예약 (`roomId`는 선택) |
| PATCH | `/api/reservations/{id}/cancel` | F4 | 예약 취소 (본문에 예약 비밀번호) |

예약 조회는 `date`, `from`, `roomId` 중 하나 이상이 있어야 하며, 취소된 예약은 제외합니다. 조건 없이 전체 예약을 돌려주지 않기 위해서입니다. `date`와 `from`은 함께 쓸 수 없습니다. 날짜별 조회는 회의실 id, 시작 시간 순으로, 회의실별 조회는 날짜, 시작 시간 순으로, 기간 조회는 날짜, 시작 시간, 회의실 id 순으로 정렬합니다.

### 4.1 회의실 목록 조회

```
GET /api/rooms

200 OK
[ { "id": 1, "name": "회의실 101호", "capacity": 4, "location": "1층" }, ... ]
```

### 4.2 예약 등록

```
POST /api/reservations
{ "roomId": 1, "date": "2026-12-21", "startTime": "10:00",
  "endTime": "11:30", "reserverName": "홍길동", "password": "1234" }

201 Created
{ "id": 15, "roomId": 1, "roomName": "회의실 101호", "date": "2026-12-21",
  "startTime": "10:00", "endTime": "11:30",
  "reserverName": "홍길동", "status": "RESERVED" }
```

### 4.3 예약 조회

```
GET /api/reservations?date=2026-12-21
GET /api/reservations?roomId=1&date=2026-12-21
GET /api/reservations?roomId=1
GET /api/reservations?from=2026-12-21
GET /api/reservations?from=2026-12-21&roomId=1

200 OK
[ { "id": 15, "roomId": 1, "roomName": "회의실 101호", "date": "2026-12-21",
    "startTime": "10:00", "endTime": "11:30",
    "reserverName": "홍길동", "status": "RESERVED" } ]
```

### 4.4 예약 취소

```
PATCH /api/reservations/15/cancel
{ "password": "1234" }

200 OK
{ "id": 15, "status": "CANCELED", "canceledAt": "2026-12-20T14:05:00" }
```

비밀번호가 틀리면 403 `INVALID_PASSWORD`로 응답합니다. 비밀번호는 URL이 아니라 요청 본문으로 받습니다.

검사 순서는 예약 존재(404), 비밀번호(403), 이미 취소(409 `ALREADY_CANCELED`), 이미 종료(409 `ALREADY_ENDED`)입니다. 비밀번호를 먼저 확인하므로, 비밀번호를 모르는 사람은 예약 상태를 알아낼 수 없습니다. 종료 시각(예약 날짜 + 종료 시간)이 현재 시각과 같거나 지났으면 종료된 예약입니다. 끝난 회의는 취소해도 비워 줄 시간이 없고 기록만 바뀌므로 막습니다.

### 4.5 에러 응답

모든 에러는 같은 형식으로 응답합니다.

```json
{ "code": "RESERVATION_CONFLICT", "message": "이미 예약된 시간입니다." }
```

| 상태 | 코드 | 상황 |
|---|---|---|
| 400 | INVALID_REQUEST | 필수 값 누락, 형식 오류, 예약자·비밀번호 규칙 위반, 잘못된 조회 조건 |
| 400 | INVALID_TIME | 시간 규칙 위반 (시작 < 종료, 30분 단위, 09:00~18:00, 최대 4시간) |
| 400 | PAST_TIME | 지난 날짜, 또는 오늘의 지난 시간 |
| 403 | INVALID_PASSWORD | 예약 비밀번호 불일치 |
| 404 | ROOM_NOT_FOUND | 없는 회의실 |
| 404 | RESERVATION_NOT_FOUND | 없는 예약 |
| 409 | RESERVATION_CONFLICT | 같은 회의실에 겹치는 예약이 있음 |
| 409 | ALREADY_CANCELED | 이미 취소된 예약 |
| 409 | ALREADY_ENDED | 이미 종료된 예약 (종료 시각이 지남) |
| 503 | LOCK_TIMEOUT | 회의실 잠금을 3초 안에 얻지 못함 |
| 500 | INTERNAL_ERROR | 예상하지 못한 서버 오류 |

## 5. 패키지 구조

```
backend/src/main/java/com/example/reservation/
├── room/          controller, service, repository, domain, dto
├── reservation/   controller, service, repository, domain, dto
└── common/
    ├── config/    CORS, Clock, PasswordEncoder 설정
    └── error/     에러 코드, 예외, 전역 예외 처리
```
