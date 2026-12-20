-- 예약 현황 더미데이터 (개발·시연용)
-- 기간: 2026-12-10 ~ 2027-01-10 평일 (12/25, 1/1 공휴일 제외)
-- 회의실: 1층~3층 30개 (회의실 101호~110호, 201호~210호, 301호~310호)
-- 합계 80건: 정상 예약 60건 (지난 예약 23건, 다가오는 예약 37건), 취소 20건
--   취소 중 4건은 같은 시간에 다른 사람이 다시 예약한 경우이다.
-- 예약 비밀번호: 모두 1234 (BCrypt 해시)
-- 같은 회의실·같은 날짜의 정상 예약끼리는 시간이 겹치지 않는다. 취소된 예약은 겹침 검사에서 빠진다.
--
-- 실행: docker exec -i meeting-room-mysql mysql --default-character-set=utf8mb4 -uroot -proot meeting_room < backend/sql/dummy-reservations.sql
-- 서버가 자동으로 실행하는 파일이 아니다. 두 번 실행하면 같은 예약이 두 번 들어가므로 한 번만 실행한다.
-- 다시 넣고 싶으면 먼저 아래 문장으로 이 기간의 예약을 지운다. (그 기간에 직접 만든 예약도 함께 지워진다.)
--   DELETE FROM reservation WHERE reservation_date BETWEEN '2026-12-10' AND '2027-01-10';

SET NAMES utf8mb4;
SET @pw = '$2a$10$wnsvtluCcpSdJ/GOHMgyKemLHMDmE4ey0vuR.BSsxdDL/1pvj/l9i';

INSERT INTO reservation
    (room_id, reservation_date, start_time, end_time, reserver_name, password_hash, status, created_at, canceled_at)
VALUES
    ((SELECT id FROM room WHERE name = '회의실 101호'), '2026-12-10', '10:30:00', '11:30:00', '이주원', @pw, 'RESERVED', '2026-12-04 10:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 102호'), '2026-12-10', '10:30:00', '12:30:00', '오서윤', @pw, 'RESERVED', '2026-11-27 13:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 306호'), '2026-12-10', '11:00:00', '13:00:00', '박수아', @pw, 'RESERVED', '2026-12-02 16:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 109호'), '2026-12-10', '11:30:00', '12:30:00', '조지우', @pw, 'RESERVED', '2026-12-09 17:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 307호'), '2026-12-10', '15:00:00', '16:00:00', '박하은', @pw, 'RESERVED', '2026-11-30 17:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 209호'), '2026-12-10', '16:00:00', '17:00:00', '임서윤', @pw, 'RESERVED', '2026-12-02 14:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 106호'), '2026-12-11', '09:00:00', '13:00:00', '강채원', @pw, 'RESERVED', '2026-12-06 15:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 202호'), '2026-12-11', '10:30:00', '11:30:00', '권현우', @pw, 'RESERVED', '2026-12-07 09:30:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 203호'), '2026-12-11', '11:00:00', '11:30:00', '박수아', @pw, 'CANCELED', '2026-12-10 14:00:00', '2026-12-10 22:50:00'),
    ((SELECT id FROM room WHERE name = '회의실 310호'), '2026-12-11', '13:30:00', '15:30:00', '이주원', @pw, 'RESERVED', '2026-12-03 12:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 305호'), '2026-12-11', '14:30:00', '15:00:00', '정예준', @pw, 'RESERVED', '2026-12-02 17:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 104호'), '2026-12-11', '16:30:00', '17:00:00', '오주원', @pw, 'RESERVED', '2026-11-30 10:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 207호'), '2026-12-14', '10:30:00', '12:00:00', '박주원', @pw, 'CANCELED', '2026-12-02 10:10:00', '2026-12-13 18:04:00'),
    ((SELECT id FROM room WHERE name = '회의실 204호'), '2026-12-14', '12:00:00', '13:00:00', '오하은', @pw, 'CANCELED', '2026-12-05 17:40:00', '2026-12-09 00:26:00'),
    ((SELECT id FROM room WHERE name = '회의실 206호'), '2026-12-14', '14:00:00', '15:30:00', '황소율', @pw, 'RESERVED', '2026-12-06 11:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 110호'), '2026-12-14', '15:00:00', '17:30:00', '황시우', @pw, 'RESERVED', '2026-12-03 11:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 107호'), '2026-12-14', '16:00:00', '18:00:00', '권유나', @pw, 'CANCELED', '2026-12-10 13:20:00', '2026-12-12 17:23:00'),
    ((SELECT id FROM room WHERE name = '회의실 107호'), '2026-12-14', '16:00:00', '18:00:00', '장현우', @pw, 'RESERVED', '2026-12-12 20:23:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 104호'), '2026-12-15', '13:00:00', '14:00:00', '장서연', @pw, 'RESERVED', '2026-12-06 13:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 109호'), '2026-12-15', '13:00:00', '16:00:00', '김주원', @pw, 'RESERVED', '2026-12-07 16:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 101호'), '2026-12-16', '09:00:00', '11:00:00', '김준서', @pw, 'CANCELED', '2026-12-14 10:10:00', '2026-12-14 17:35:00'),
    ((SELECT id FROM room WHERE name = '회의실 110호'), '2026-12-16', '09:30:00', '11:30:00', '최소율', @pw, 'CANCELED', '2026-12-12 17:10:00', '2026-12-14 13:35:00'),
    ((SELECT id FROM room WHERE name = '회의실 101호'), '2026-12-16', '11:30:00', '13:00:00', '조하은', @pw, 'CANCELED', '2026-12-14 10:10:00', '2026-12-16 01:39:00'),
    ((SELECT id FROM room WHERE name = '회의실 106호'), '2026-12-17', '10:00:00', '11:00:00', '최하은', @pw, 'RESERVED', '2026-12-05 13:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 210호'), '2026-12-17', '11:30:00', '12:30:00', '이지호', @pw, 'RESERVED', '2026-12-04 09:30:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 302호'), '2026-12-17', '14:30:00', '16:30:00', '김민준', @pw, 'RESERVED', '2026-12-13 09:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 210호'), '2026-12-17', '16:30:00', '17:30:00', '신채원', @pw, 'RESERVED', '2026-12-14 11:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 308호'), '2026-12-18', '09:00:00', '11:00:00', '정하준', @pw, 'RESERVED', '2026-12-11 14:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 209호'), '2026-12-18', '11:00:00', '13:00:00', '장소율', @pw, 'RESERVED', '2026-12-05 09:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 110호'), '2026-12-18', '13:30:00', '14:00:00', '강준서', @pw, 'RESERVED', '2026-12-17 12:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 305호'), '2026-12-18', '16:30:00', '17:30:00', '권민준', @pw, 'CANCELED', '2026-12-15 17:40:00', '2026-12-16 16:35:00'),
    ((SELECT id FROM room WHERE name = '회의실 204호'), '2026-12-21', '14:00:00', '16:00:00', '정주원', @pw, 'RESERVED', '2026-12-14 16:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 107호'), '2026-12-21', '14:30:00', '17:30:00', '서시우', @pw, 'CANCELED', '2026-12-13 17:00:00', '2026-12-17 23:19:00'),
    ((SELECT id FROM room WHERE name = '회의실 208호'), '2026-12-21', '15:00:00', '16:30:00', '황다은', @pw, 'RESERVED', '2026-12-12 12:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 203호'), '2026-12-21', '16:00:00', '17:00:00', '김도윤', @pw, 'RESERVED', '2026-12-15 14:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 105호'), '2026-12-22', '09:00:00', '11:30:00', '서유나', @pw, 'RESERVED', '2026-12-17 10:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 207호'), '2026-12-22', '12:00:00', '15:00:00', '서주원', @pw, 'RESERVED', '2026-12-08 09:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 202호'), '2026-12-22', '12:30:00', '16:30:00', '윤다은', @pw, 'CANCELED', '2026-12-15 17:20:00', '2026-12-16 16:14:00'),
    ((SELECT id FROM room WHERE name = '회의실 303호'), '2026-12-23', '09:00:00', '13:00:00', '권예준', @pw, 'RESERVED', '2026-12-19 09:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 108호'), '2026-12-23', '10:00:00', '11:30:00', '신예준', @pw, 'RESERVED', '2026-12-16 16:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 301호'), '2026-12-23', '10:30:00', '12:30:00', '한건우', @pw, 'RESERVED', '2026-12-15 14:50:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 103호'), '2026-12-23', '13:00:00', '14:00:00', '서도윤', @pw, 'RESERVED', '2026-12-15 17:30:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 108호'), '2026-12-23', '14:00:00', '15:00:00', '강수아', @pw, 'CANCELED', '2026-12-19 13:00:00', '2026-12-20 07:09:00'),
    ((SELECT id FROM room WHERE name = '회의실 108호'), '2026-12-23', '14:00:00', '15:00:00', '황예준', @pw, 'RESERVED', '2026-12-20 09:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 310호'), '2026-12-23', '15:00:00', '17:30:00', '오예준', @pw, 'RESERVED', '2026-12-19 04:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 203호'), '2026-12-24', '11:30:00', '13:30:00', '정채원', @pw, 'RESERVED', '2026-12-14 16:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 107호'), '2026-12-24', '12:00:00', '14:30:00', '서예준', @pw, 'RESERVED', '2026-12-18 11:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 208호'), '2026-12-24', '12:30:00', '16:30:00', '이다은', @pw, 'RESERVED', '2026-12-13 16:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 301호'), '2026-12-24', '13:00:00', '15:00:00', '최채원', @pw, 'RESERVED', '2026-12-15 10:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 201호'), '2026-12-24', '15:30:00', '16:00:00', '이준서', @pw, 'CANCELED', '2026-12-16 11:40:00', '2026-12-19 03:02:00'),
    ((SELECT id FROM room WHERE name = '회의실 104호'), '2026-12-24', '16:00:00', '16:30:00', '박시우', @pw, 'RESERVED', '2026-12-12 09:40:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 304호'), '2026-12-28', '09:00:00', '10:00:00', '정수아', @pw, 'CANCELED', '2026-12-18 22:00:00', '2026-12-19 12:21:00'),
    ((SELECT id FROM room WHERE name = '회의실 304호'), '2026-12-28', '09:00:00', '10:00:00', '이주원', @pw, 'RESERVED', '2026-12-19 17:21:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 205호'), '2026-12-28', '13:00:00', '14:00:00', '이서윤', @pw, 'RESERVED', '2026-12-19 11:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 208호'), '2026-12-28', '13:30:00', '15:00:00', '신하준', @pw, 'RESERVED', '2026-12-18 09:20:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 304호'), '2026-12-28', '16:00:00', '17:30:00', '황수아', @pw, 'RESERVED', '2026-12-15 09:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 210호'), '2026-12-30', '09:30:00', '11:30:00', '한유나', @pw, 'RESERVED', '2026-12-19 04:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 108호'), '2026-12-30', '10:00:00', '12:00:00', '김예준', @pw, 'CANCELED', '2026-12-16 16:20:00', '2026-12-19 05:44:00'),
    ((SELECT id FROM room WHERE name = '회의실 103호'), '2026-12-30', '11:00:00', '12:30:00', '조주원', @pw, 'RESERVED', '2026-12-19 12:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 205호'), '2026-12-31', '09:00:00', '11:00:00', '최현우', @pw, 'RESERVED', '2026-12-18 13:10:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 203호'), '2026-12-31', '10:00:00', '12:00:00', '황민준', @pw, 'CANCELED', '2026-12-20 03:00:00', '2026-12-20 07:07:00'),
    ((SELECT id FROM room WHERE name = '회의실 202호'), '2026-12-31', '11:30:00', '13:30:00', '박서연', @pw, 'RESERVED', '2026-12-19 10:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 305호'), '2026-12-31', '12:30:00', '13:30:00', '이소율', @pw, 'CANCELED', '2026-12-18 10:20:00', '2026-12-19 13:15:00'),
    ((SELECT id FROM room WHERE name = '회의실 305호'), '2026-12-31', '12:30:00', '13:30:00', '윤현우', @pw, 'RESERVED', '2026-12-19 17:15:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 209호'), '2026-12-31', '14:30:00', '16:00:00', '오수아', @pw, 'RESERVED', '2026-12-18 09:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 201호'), '2027-01-04', '09:00:00', '10:30:00', '박하준', @pw, 'RESERVED', '2026-12-19 10:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 207호'), '2027-01-04', '10:30:00', '12:30:00', '한하은', @pw, 'RESERVED', '2026-12-18 14:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 201호'), '2027-01-04', '15:00:00', '17:00:00', '서수아', @pw, 'CANCELED', '2026-12-19 12:00:00', '2026-12-19 12:33:00'),
    ((SELECT id FROM room WHERE name = '회의실 309호'), '2027-01-05', '12:30:00', '14:00:00', '장시우', @pw, 'RESERVED', '2026-12-18 17:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 109호'), '2027-01-05', '15:00:00', '17:00:00', '조지우', @pw, 'RESERVED', '2026-12-18 12:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 210호'), '2027-01-06', '09:00:00', '10:30:00', '이현우', @pw, 'RESERVED', '2026-12-19 00:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 207호'), '2027-01-06', '12:30:00', '13:30:00', '서준서', @pw, 'CANCELED', '2026-12-20 00:00:00', '2026-12-20 08:39:00'),
    ((SELECT id FROM room WHERE name = '회의실 104호'), '2027-01-06', '13:30:00', '14:30:00', '강지민', @pw, 'RESERVED', '2026-12-18 11:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 301호'), '2027-01-07', '12:30:00', '13:30:00', '오지민', @pw, 'CANCELED', '2026-12-19 19:00:00', '2026-12-20 05:49:00'),
    ((SELECT id FROM room WHERE name = '회의실 302호'), '2027-01-07', '13:30:00', '16:30:00', '최준서', @pw, 'RESERVED', '2026-12-19 20:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 308호'), '2027-01-07', '15:00:00', '16:00:00', '권도윤', @pw, 'RESERVED', '2026-12-18 13:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 108호'), '2027-01-08', '10:00:00', '14:00:00', '정지호', @pw, 'RESERVED', '2026-12-19 23:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 304호'), '2027-01-08', '12:30:00', '13:30:00', '김채원', @pw, 'RESERVED', '2026-12-18 23:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 202호'), '2027-01-08', '13:00:00', '14:00:00', '장소율', @pw, 'RESERVED', '2026-12-19 22:00:00', NULL),
    ((SELECT id FROM room WHERE name = '회의실 105호'), '2027-01-08', '14:00:00', '17:00:00', '최서연', @pw, 'CANCELED', '2026-12-19 09:00:00', '2026-12-20 02:37:00');
