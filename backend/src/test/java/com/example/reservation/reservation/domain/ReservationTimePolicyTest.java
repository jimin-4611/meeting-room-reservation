package com.example.reservation.reservation.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import org.junit.jupiter.api.Test;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;

class ReservationTimePolicyTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 21, 10, 10);
    private static final LocalDate TOMORROW = NOW.toLocalDate().plusDays(1);

    @Test
    void 규칙을_모두_지키면_통과한다() {
        assertThatCode(() -> validate(TOMORROW, "09:00", "13:00")).doesNotThrowAnyException();
        assertThatCode(() -> validate(TOMORROW, "17:30", "18:00")).doesNotThrowAnyException();
    }

    @Test
    void 종료가_시작보다_늦지_않으면_거절한다() {
        assertInvalid(TOMORROW, "11:00", "11:00", "종료 시간은 시작 시간보다 늦어야 합니다.");
        assertInvalid(TOMORROW, "11:00", "10:00", "종료 시간은 시작 시간보다 늦어야 합니다.");
    }

    @Test
    void 삼십분_단위가_아니면_거절한다() {
        assertInvalid(TOMORROW, "10:15", "11:00", "30분 단위");
        assertInvalid(TOMORROW, "10:00", "10:45", "30분 단위");
        assertInvalid(TOMORROW, "10:00:30", "11:00", "30분 단위");
    }

    @Test
    void 이용_가능_시간을_벗어나면_거절한다() {
        assertInvalid(TOMORROW, "08:30", "09:30", "09:00부터 18:00");
        assertInvalid(TOMORROW, "17:30", "18:30", "09:00부터 18:00");
    }

    @Test
    void 네_시간을_넘으면_거절한다() {
        assertInvalid(TOMORROW, "09:00", "13:30", "최대 4시간");
    }

    @Test
    void 지난_날짜나_지난_시간이면_PAST_TIME으로_거절한다() {
        assertPast(NOW.toLocalDate().minusDays(1), "10:00", "11:00", "지난 날짜");
        assertPast(NOW.toLocalDate(), "10:00", "11:00", "이미 지난 시간");
        assertThatCode(() -> validate(NOW.toLocalDate(), "10:30", "11:00")).doesNotThrowAnyException();
    }

    private static void validate(LocalDate date, String start, String end) {
        ReservationTimePolicy.validate(date, LocalTime.parse(start), LocalTime.parse(end), NOW);
    }

    // 시간 형식·범위 위반은 INVALID_TIME이다.
    private static void assertInvalid(LocalDate date, String start, String end, String messagePart) {
        assertRejected(date, start, end, messagePart, ErrorCode.INVALID_TIME);
    }

    private static void assertPast(LocalDate date, String start, String end, String messagePart) {
        assertRejected(date, start, end, messagePart, ErrorCode.PAST_TIME);
    }

    private static void assertRejected(LocalDate date, String start, String end, String messagePart,
                                       ErrorCode expected) {
        assertThatThrownBy(() -> validate(date, start, end))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining(messagePart)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(expected);
    }
}
