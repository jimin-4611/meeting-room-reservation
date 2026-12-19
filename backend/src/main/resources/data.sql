-- 회의실 초기 데이터: 1층~10층, 층마다 01호~10호, 모두 100개.
-- 이름은 "회의실 {층}{호 두 자리}호"이다. 예: 회의실 101호, 회의실 210호, 회의실 1001호.
-- 수용 인원은 호수로 정한다: 01~04호 4명, 05~07호 6명, 08~09호 10명, 10호 20명.
-- 서버를 켤 때마다 실행되므로 이미 있는 이름은 NOT EXISTS로 고르지 않는다.
-- (INSERT IGNORE만 쓰면 건너뛴 행도 AUTO_INCREMENT 번호를 써 버려 재시작마다 id가 100개씩 빈다.)
-- INSERT IGNORE는 name UNIQUE 제약과 함께 동시에 실행될 때의 중복을 막는 마지막 안전장치다.
-- ORDER BY로 층, 호 순서대로 넣어 빈 표에서는 id가 101호 = 1, 1010호 = 100이 된다.
INSERT IGNORE INTO room (name, capacity, location)
WITH RECURSIVE seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM seq WHERE n < 10
)
SELECT CONCAT('회의실 ', floors.n * 100 + rooms.n, '호'),
       CASE
           WHEN rooms.n <= 4 THEN 4
           WHEN rooms.n <= 7 THEN 6
           WHEN rooms.n <= 9 THEN 10
           ELSE 20
       END,
       CONCAT(floors.n, '층')
FROM seq AS floors
CROSS JOIN seq AS rooms
WHERE NOT EXISTS (
    SELECT 1 FROM room WHERE room.name = CONCAT('회의실 ', floors.n * 100 + rooms.n, '호')
)
ORDER BY floors.n, rooms.n;
