# 회의실 예약 서비스

회의실 100개의 예약 현황을 보고, 예약하고, 예약 비밀번호로 취소하는 웹 서비스입니다.
**같은 회의실의 같은 시간에 예약 요청이 동시에 몰려도 1건만 등록되도록** 만드는 것이 핵심입니다.

| 회의실 목록 | 예약하기 | 예약 현황·취소 |
|---|---|---|
| ![회의실 목록](docs/screen-rooms.png) | ![예약하기](docs/screen-reserve.png) | ![예약 현황](docs/screen-reservations.png) |

## 목차

1. [기술 스택](#1-기술-스택)
2. [실행 방법](#2-실행-방법)
3. [기능](#3-기능)
4. [예약 규칙](#4-예약-규칙)
5. [데이터베이스 설계](#5-데이터베이스-설계)
6. [API](#6-api)
7. [겹치는 예약을 막은 방법](#7-겹치는-예약을-막은-방법)
8. [동시 예약 테스트 결과](#8-동시-예약-테스트-결과)
9. [만들지 않은 것과 이유](#9-만들지-않은-것과-이유)
10. [폴더 구조](#10-폴더-구조)
11. [직접 한 부분](#11-직접-한-부분)
12. [AI가 만든 부분](#12-ai가-만든-부분)

## 1. 기술 스택

| 구분 | 기술 |
|---|---|
| 백엔드 | Java 21, Spring Boot 3.5.16, Spring Data JPA, Gradle |
| 데이터베이스 | MySQL 8.0 (Docker) |
| 프론트엔드 | React 19, Vite (라우터·상태 관리·UI 라이브러리 없음) |
| 암호화 | Spring Security Crypto (예약 비밀번호 BCrypt 해시) |
| 테스트 | JUnit 5, k6 (동시 예약 부하 테스트) |

## 2. 실행 방법

### 준비물

- JDK 21
- Node.js와 npm
- Docker (Docker Compose 포함)

### 실행

저장소 최상위 폴더에서 아래 순서대로 실행합니다.

```bash
# 1. MySQL 실행 (호스트 포트 3310)
docker compose up -d

# 2. 백엔드 실행 → http://localhost:8080
cd backend
./gradlew bootRun        # Windows: .\gradlew.bat bootRun

# 3. 프론트엔드 실행 (새 터미널) → http://localhost:5173
cd frontend
npm install
npm run dev
```

- 백엔드를 켜면 `schema.sql`로 표를 만들고 `data.sql`로 회의실 100개를 넣습니다. 따로 할 일은 없습니다.
- 백엔드 CORS가 `http://localhost:5173`만 허용하므로 프론트엔드 포트는 5173으로 고정되어 있습니다.

### 시연용 예약 데이터 (선택)

예약 현황 화면을 채워 보고 싶으면 더미 예약 80건(정상 60건, 취소 20건)을 넣을 수 있습니다.

```bash
docker exec -i meeting-room-mysql mysql -uroot -proot --default-character-set=utf8mb4 meeting_room < backend/sql/dummy-reservations.sql
```

### 테스트

```bash
# 백엔드: 검증 규칙, API, 동시 예약 테스트 (MySQL이 켜져 있어야 합니다)
cd backend
./gradlew test

# 프론트엔드: 시간 칩 선택 규칙, 시간 계산 단위 테스트
cd frontend
npm test

# 동시 예약 부하 테스트 (백엔드를 먼저 켜 두고 저장소 최상위에서)
docker compose --profile k6 run --rm k6
```

백엔드 테스트는 개발용 DB(`meeting_room`)를 건드리지 않도록 별도 DB(`meeting_room_test`)를 씁니다. 없으면 자동으로 만듭니다.

## 3. 기능

| 번호 | 기능 | 설명 |
|---|---|---|
| F1 | 회의실 목록 조회 | 회의실 100개를 카드 목록으로 보여 줍니다. 이름 검색, 인원, 층으로 거를 수 있습니다. |
| F2 | 예약 등록 | 달력에서 날짜를, 30분 단위 시간 칩에서 시간을 고른 뒤 예약자 이름과 비밀번호(숫자 4자리)를 입력합니다. |
| F3 | 예약 조회 | 날짜별, 회의실별, `오늘 이후` 전체 예약을 조회합니다. 예약자 이름으로 거를 수 있습니다. |
| F4 | 예약 취소 | 예약 목록에서 비밀번호를 입력하면 취소됩니다. 이미 끝난 예약은 취소할 수 없습니다. |
| F5 | 겹치는 예약 방지 | 같은 회의실, 겹치는 시간의 예약은 등록되지 않습니다. 동시에 요청이 와도 1건만 등록됩니다. |

화면에서도 이미 예약된 시간과 지난 시간은 고를 수 없게 막지만, 최종 판단은 서버가 합니다.
예약 도중 다른 사람이 먼저 예약하면 `이미 예약된 시간이에요` 안내와 함께 시간 선택 단계로 돌아가고, 예약 현황을 다시 불러옵니다.

## 4. 예약 규칙

| 항목 | 규칙 |
|---|---|
| 시간 단위 | 30분 (`HH:00`, `HH:30`) |
| 이용 가능 시간 | 09:00 \~ 18:00 |
| 예약 길이 | 최소 30분, 최대 4시간 |
| 날짜 | 지난 날짜는 불가. 오늘이면 현재 시각 이후에 시작하는 예약만 가능 (한국 시간 기준) |
| 예약자 | 필수, 1\~50자 |
| 예약 비밀번호 | 숫자 4자리. BCrypt 해시로 저장하고 응답에는 넣지 않음 |
| 시간 경계 | 끝 시각은 포함하지 않음. 10:00\~11:00과 11:00\~12:00은 둘 다 예약 가능 |
| 취소 | 행을 지우지 않고 상태를 `CANCELED`로 바꿈. 취소된 시간대는 다시 예약 가능 |
| 취소 권한 | 비밀번호가 틀리면 403. 이미 끝난 예약은 409 |

## 5. 데이터베이스 설계

### 관계

회의실 하나에 예약이 여러 개 연결됩니다(1:N).

```mermaid
erDiagram
    room ||--o{ reservation : "예약"
    room {
        BIGINT id PK
        VARCHAR(50) name UK "회의실 이름"
        INT capacity "수용 인원"
        VARCHAR(100) location "위치 (예: 3층)"
        DATETIME created_at "생성 일시"
    }
    reservation {
        BIGINT id PK
        BIGINT room_id FK "room.id 참조"
        DATE reservation_date "예약 날짜"
        TIME start_time "시작 시간"
        TIME end_time "종료 시간"
        VARCHAR(50) reserver_name "예약자"
        VARCHAR(100) password_hash "비밀번호 해시 (BCrypt)"
        VARCHAR(20) status "RESERVED / CANCELED"
        DATETIME created_at "예약 일시"
        DATETIME canceled_at "취소 일시"
    }
```

### room (회의실)

| 항목 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 회의실 ID |
| name | VARCHAR(50) | NOT NULL, UNIQUE | 회의실 이름 (예: 회의실 101호) |
| capacity | INT | NOT NULL | 수용 인원 |
| location | VARCHAR(100) | NULL | 위치 (예: 1층) |
| created_at | DATETIME | NOT NULL, 기본값 현재 시각 | 생성 일시 |

회의실은 `data.sql`로 넣습니다. 1층\~10층, 층마다 01호\~10호로 모두 100개이고, 수용 인원은 01\~04호 4명, 05\~07호 6명, 08\~09호 10명, 10호 20명입니다.

### reservation (예약)

| 항목 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 예약 ID |
| room_id | BIGINT | FK, NOT NULL | room.id 참조 |
| reservation_date | DATE | NOT NULL | 예약 날짜 |
| start_time | TIME | NOT NULL | 시작 시간 |
| end_time | TIME | NOT NULL | 종료 시간 |
| reserver_name | VARCHAR(50) | NOT NULL | 예약자 |
| password_hash | VARCHAR(100) | NOT NULL | 예약 비밀번호 해시 (BCrypt) |
| status | VARCHAR(20) | NOT NULL | `RESERVED` / `CANCELED` |
| created_at | DATETIME | NOT NULL, 기본값 현재 시각 | 예약 일시 |
| canceled_at | DATETIME | NULL | 취소 일시 |

### 인덱스와 제약

| 이름 | 내용 | 용도 |
|---|---|---|
| `idx_reservation_room_date` | (room_id, reservation_date) | 겹침 검사, 회의실별 조회 |
| `idx_reservation_date` | (reservation_date) | 날짜별 조회 |
| `ck_reservation_time` | start_time < end_time | 시간 순서를 DB에서도 보장 |
| `ck_reservation_status` | status IN ('RESERVED', 'CANCELED') | 상태 값 제한 |
| `uk_room_name` | name UNIQUE | 회의실 이름 중복 방지 |

표는 `schema.sql`로 만들고, JPA는 `ddl-auto: validate`로 엔티티와 표가 맞는지만 검사합니다.

## 6. API

| 메서드 | 경로 | 기능 | 주요 응답 |
|---|---|---|---|
| GET | `/api/rooms` | 회의실 목록 | 200 |
| POST | `/api/reservations` | 예약 등록 | 201, 400, 404, 409, 503 |
| GET | `/api/reservations?date=` | 날짜별 예약 (전체 회의실) | 200, 400 |
| GET | `/api/reservations?roomId=&date=` | 회의실별 예약 (`date` 생략 가능) | 200, 400, 404 |
| GET | `/api/reservations?from=&roomId=` | `from` 날짜 이후 예약 (`roomId` 생략 가능) | 200, 400 |
| PATCH | `/api/reservations/{id}/cancel` | 예약 취소 (본문에 비밀번호) | 200, 403, 404, 409 |

예약 등록 예시:

```http
POST /api/reservations
Content-Type: application/json

{ "roomId": 1, "date": "2026-12-21", "startTime": "10:00", "endTime": "11:30",
  "reserverName": "홍길동", "password": "1234" }
```

```json
201 Created
{ "id": 15, "roomId": 1, "roomName": "회의실 101호", "date": "2026-12-21",
  "startTime": "10:00", "endTime": "11:30", "reserverName": "홍길동", "status": "RESERVED" }
```

에러는 모두 같은 형식으로 응답합니다.

```json
{ "code": "RESERVATION_CONFLICT", "message": "이미 예약된 시간입니다." }
```

| 상태 | 코드 | 상황 |
|---|---|---|
| 400 | `INVALID_REQUEST` | 필수 값 누락, 형식 오류, 잘못된 조회 조건 |
| 400 | `INVALID_TIME` | 30분 단위, 09\~18시, 최대 4시간 규칙 위반 |
| 400 | `PAST_TIME` | 지난 날짜·시간 |
| 403 | `INVALID_PASSWORD` | 예약 비밀번호 불일치 |
| 404 | `ROOM_NOT_FOUND`, `RESERVATION_NOT_FOUND` | 없는 회의실·예약 |
| 409 | `RESERVATION_CONFLICT` | 겹치는 예약이 있음 |
| 409 | `ALREADY_CANCELED`, `ALREADY_ENDED` | 이미 취소됐거나 끝난 예약 |
| 503 | `LOCK_TIMEOUT` | 회의실 잠금을 3초 안에 얻지 못함 |

요청·응답 전체와 검사 순서는 [DESIGN.md](DESIGN.md#4-api-설계)에 있습니다.

## 7. 겹치는 예약을 막은 방법

### 겹침 판정

같은 회의실, 같은 날짜의 `RESERVED` 예약 중 아래 조건을 만족하는 것이 있으면 겹치는 예약입니다.

```
기존.start_time < 새.end_time  AND  기존.end_time > 새.start_time
```

끝 시각은 포함하지 않으므로 이어 붙은 예약(10:00\~11:00, 11:00\~12:00)은 겹치지 않습니다. 취소된 예약은 검사에서 빠집니다.

### 문제: 검사만으로는 동시 요청을 못 막는다

"겹치는 예약이 있는지 조회 → 없으면 저장"을 그냥 실행하면, 같은 순간에 들어온 요청 두 개가 둘 다 "없음"을 보고 둘 다 저장할 수 있습니다.

### 해결: 회의실 행 비관적 잠금

예약 등록을 하나의 트랜잭션으로 묶고, 겹침 검사 전에 **회의실 행을 잠급니다**.

```mermaid
sequenceDiagram
    participant A as 요청 A
    participant B as 요청 B
    participant DB as MySQL
    A->>DB: SELECT room FOR UPDATE (잠금 획득)
    B->>DB: SELECT room FOR UPDATE (대기)
    A->>DB: 겹치는 예약 조회 → 없음
    A->>DB: INSERT reservation
    A->>DB: COMMIT (잠금 해제)
    DB-->>B: 잠금 획득
    B->>DB: 겹치는 예약 조회 → A의 예약 있음
    B-->>B: 409 Conflict
```

1. `SELECT * FROM room WHERE id = ? FOR UPDATE`로 회의실 행을 잠급니다.
2. 겹치는 예약이 있는지 조회합니다.
3. 겹치면 409 `RESERVATION_CONFLICT`, 없으면 저장합니다.
4. 커밋하면서 잠금을 풉니다.

같은 회의실 요청은 차례로 처리되고, **다른 회의실 요청은 서로 막지 않습니다**.

```java
// RoomRepository
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select r from Room r where r.id = :id")
Optional<Room> findByIdForUpdate(@Param("id") Long id);

// ReservationService
@Transactional(isolation = Isolation.READ_COMMITTED)
public ReservationResponse create(ReservationCreateRequest request) {
    ReservationTimePolicy.validate(...);                          // 시간 규칙 검사
    String passwordHash = passwordEncoder.encode(request.password()); // 잠금 전에 해시 계산
    Room room = roomRepository.findByIdForUpdate(request.roomId())    // 회의실 행 잠금
            .orElseThrow(...);
    if (reservationRepository.existsOverlapping(...)) {               // 겹침 검사
        throw new BusinessException(ErrorCode.RESERVATION_CONFLICT);
    }
    return ReservationResponse.from(reservationRepository.save(...)); // 저장
}
```

### 설계하면서 정한 것

| 결정 | 이유 |
|---|---|
| 예약 행이 아니라 **회의실 행**을 잠금 | 아직 예약이 없는 시간대는 잠글 예약 행이 없습니다. 회의실 행은 항상 있으므로 확실하게 순서를 세울 수 있습니다. |
| 격리 수준 **READ COMMITTED** | MySQL 기본값(REPEATABLE READ)에서는 잠금을 기다리기 전의 스냅샷 때문에 앞 요청이 방금 커밋한 예약이 안 보일 수 있습니다. READ COMMITTED에서는 잠금을 얻은 뒤의 조회가 항상 최신 커밋을 봅니다. |
| BCrypt 해시를 **잠금 전에** 계산 | 해시 계산은 느립니다. 잠금을 쥐고 있는 시간을 줄여 같은 회의실의 대기 시간을 줄입니다. |
| 잠금 대기 **3초** 제한 | `innodb_lock_wait_timeout=3`을 DB 연결 설정에 넣었습니다(MySQL은 JPA 잠금 대기 힌트를 지원하지 않음). 넘으면 503 `LOCK_TIMEOUT`으로 응답합니다. |
| Redis 분산 잠금은 쓰지 않음 | 예약 데이터의 기준은 MySQL 한 곳이고, 검사와 저장을 같은 트랜잭션에서 처리하는 것이 가장 확실합니다. Redis를 더하면 관리할 시스템과 실패 경우(장애, 잠금 만료)가 늘어납니다. 회의실 예약은 한 회의실에 요청이 대량으로 몰리는 서비스가 아니므로 DB 잠금으로 충분하다고 판단했습니다. |

## 8. 동시 예약 테스트 결과

### k6 부하 테스트

같은 회의실(1번), 같은 날짜·시간(10:00\~11:00)에 예약 요청 20건을 동시에 보냈습니다(VU 20개 × 각 1회).

| 응답 | 기대 | 결과 |
|---|---|---|
| 201 Created | 1건 | **1건** |
| 409 Conflict | 19건 | **19건** |
| 그 밖의 응답 | 0건 | **0건** |

응답 시간: 평균 192.9ms, p95 273.5ms, 최대 276.6ms (2026-12-20 실행)

![k6 테스트 결과](docs/k6-summary.png)

결과 기준을 k6 임계값(thresholds)으로 걸어 두어서, 1건 성공·19건 실패가 아니면 k6가 실패로 끝납니다. 다시 실행해도 같은 결과가 나오도록 비어 있는 날짜를 자동으로 찾아 요청합니다.

### JUnit 동시성 테스트

`ReservationConcurrencyTest`에서 같은 시나리오(같은 회의실, 같은 시간 20건 동시 요청 → 성공 1건, 겹침 실패 19건, 저장 1건)를 스레드로 검증합니다. `./gradlew test`에 포함됩니다.

## 9. 만들지 않은 것과 이유

| 항목 | 이유 |
|---|---|
| 실시간 반영(소켓) | 예약 등록·취소 후, 예약 실패(409) 시, 예약 `다음` 단계로 넘어갈 때 예약 현황을 다시 불러옵니다. |
| Redis 분산 잠금 | [7장](#설계하면서-정한-것)의 이유로 DB 잠금만 씁니다. |

## 10. 폴더 구조

```
meeting-room-reservation/
├── backend/                 Spring Boot API 서버
│   ├── src/main/java/com/example/reservation/
│   │   ├── room/            회의실 (controller, service, repository, domain, dto)
│   │   ├── reservation/     예약 (controller, service, repository, domain, dto)
│   │   └── common/          설정(CORS, Clock, PasswordEncoder), 에러 처리
│   ├── src/main/resources/  application.yml, schema.sql, data.sql
│   └── sql/                 시연용 더미 예약 데이터
├── frontend/                React 화면
│   └── src/                 api, pages, components, hooks, utils
├── k6/                      동시 예약 부하 테스트 스크립트
├── docker-compose.yml       MySQL, k6
├── DESIGN.md                백엔드 설계서 (기능, DB, API)
└── FRONTEND.md              화면 설계서 (화면 구성, 동작 규칙, 예외 처리)
```

자세한 설계는 [DESIGN.md](DESIGN.md)와 [FRONTEND.md](FRONTEND.md)에 있습니다.

## 11. 직접 한 부분

| 항목 | 내용 |
|---|---|
| 예약 규칙 | 30분 단위, 이용 시간 09:00\~18:00, 1회 최대 4시간으로 정했습니다. |
| 취소 방식 | 로그인 없이 예약할 때 정한 비밀번호로 취소하도록 정했습니다. |
| `docker-compose.yml` | MySQL 컨테이너 설정을 작성했습니다. |
| `application.yml` | DB 연결과 JPA 설정을 작성했습니다. |
| "다음" 버튼 확인 | 예약하기 화면에서 "다음"을 누를 때 DB를 다시 조회해, 그사이 예약된 시간이면 넘어가지 않도록 했습니다. |
| 회의실 데이터 | 1층\~10층, 층마다 01호\~10호로 회의실 100개(회의실 101호\~1010호)를 만들도록 정했습니다. |
| 종료된 예약 취소 | 이미 끝난 예약은 화면뿐 아니라 서버에서도 취소되지 않게 했습니다. |
| 화면 구성 | 세로로 긴 회의실 카드 목록을 화면 가운데에 두고 모바일에서도 쓸 수 있게 했습니다. 카드에는 이름, 수용 인원, 층을 보여 주고, 누르면 펼쳐지며 예약하기·예약현황보기 버튼이 나오게 했습니다. |
| 리모컨 | 목록 오른쪽에 회의실·예약 현황으로 이동하는 리모컨을 두고, 애니메이션으로 접었다 펼 수 있게 했습니다. |
| 예약 화면 | 모바일 예약 앱처럼 달력과 시간 칩으로 날짜와 시간을 고르게 했습니다. |
| 시간 칩 선택 | 예약된 시간은 회색으로 막고, 이어서 최대 8칸(4시간)까지 고르게 했습니다. 두 칸을 누르면 사이가 채워지고, 사이에 막힌 칸이 있으면 새로 고릅니다. |
| 필터 | 회의실 목록과 예약 현황에 필터를 넣었습니다. |
| 예약 취소 화면 | 예약 현황에서 예약을 누르면 취소하기 버튼이, 그 버튼을 누르면 바로 아래에 비밀번호 입력창이 나오게 했습니다. |
| 알림 팝업 | 이미 예약된 시간과 예약 성공을 팝업으로 알리게 했습니다. |
| 화면 규칙 | 흰색·검정 계열 색(순수 검정·흰색 제외), 세로 여백 8·16·24(묶음 안 8, 묶음 사이 24), 왼쪽 정렬, 카드 안쪽 여백 사방 동일, 버튼 높이 48 이상과 위아래 간격 8, 선택 칩은 한 줄 가로 스크롤로 정했습니다. |
| 목록 스크롤 | 회의실 목록과 예약 현황은 창 전체가 아니라 상자 안에서만 스크롤되게 했습니다. |
| 탭 아이콘 | 시계 모양 아이콘으로 바꿨습니다. |

## 12. AI가 만든 부분

위에서 정한 규칙과 화면 구성을 바탕으로 AI가 구현했습니다.

| 항목 | 내용 |
|---|---|
| 메인 로직 | 회의실 조회, 예약 등록·조회·취소 API와 겹치는 예약을 막는 로직(회의실 행 잠금, 겹침 검사)을 구현했습니다. |
| 전체 화면 구현 | 회의실 목록, 예약하기, 예약 현황·취소 화면을 React로 구현했습니다. |
