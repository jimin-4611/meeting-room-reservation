-- 테스트 전용 DB(meeting_room_test)만 실행 때마다 표를 새로 만든다.
-- 회의실 id가 항상 1(101호)~100(1010호)이 되어 테스트가 id로 회의실을 가리킬 수 있다.
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS room;
