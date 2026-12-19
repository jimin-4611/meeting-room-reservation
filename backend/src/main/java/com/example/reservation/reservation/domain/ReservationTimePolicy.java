package com.example.reservation.reservation.domain;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;

/**
 * 예약 시간 규칙: 30분 단위, 09:00~18:00, 최대 4시간, 지난 시간 불가.
 * 시간 형식·범위 위반은 INVALID_TIME, 지난 날짜·시간은 PAST_TIME으로 구분해
 * 화면이 메시지 문구가 아니라 코드로 "시간을 다시 고르게" 할 수 있게 한다.
 */
public final class ReservationTimePolicy {

    public static final LocalTime OPEN_TIME = LocalTime.of(9, 0);
    public static final LocalTime CLOSE_TIME = LocalTime.of(18, 0);
    public static final int SLOT_MINUTES = 30;
    public static final Duration MAX_DURATION = Duration.ofHours(4);

    private ReservationTimePolicy() {
    }

    public static void validate(LocalDate date, LocalTime startTime, LocalTime endTime, LocalDateTime now) {
        if (!startTime.isBefore(endTime)) {
            throw invalidTime("종료 시간은 시작 시간보다 늦어야 합니다.");
        }
        if (!isOnSlot(startTime) || !isOnSlot(endTime)) {
            throw invalidTime("시작·종료 시간은 30분 단위로 입력해 주세요.");
        }
        if (startTime.isBefore(OPEN_TIME) || endTime.isAfter(CLOSE_TIME)) {
            throw invalidTime("예약은 09:00부터 18:00 사이에만 할 수 있습니다.");
        }
        if (Duration.between(startTime, endTime).compareTo(MAX_DURATION) > 0) {
            throw invalidTime("한 번에 최대 4시간까지 예약할 수 있습니다.");
        }
        if (date.isBefore(now.toLocalDate())) {
            throw new BusinessException(ErrorCode.PAST_TIME, "지난 날짜는 예약할 수 없습니다.");
        }
        if (date.isEqual(now.toLocalDate()) && !startTime.isAfter(now.toLocalTime())) {
            throw new BusinessException(ErrorCode.PAST_TIME, "이미 지난 시간은 예약할 수 없습니다.");
        }
    }

    private static boolean isOnSlot(LocalTime time) {
        return time.getMinute() % SLOT_MINUTES == 0 && time.getSecond() == 0 && time.getNano() == 0;
    }

    private static BusinessException invalidTime(String message) {
        return new BusinessException(ErrorCode.INVALID_TIME, message);
    }
}
