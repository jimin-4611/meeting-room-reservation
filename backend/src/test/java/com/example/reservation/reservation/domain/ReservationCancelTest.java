package com.example.reservation.reservation.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import org.junit.jupiter.api.Test;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;

class ReservationCancelTest {

    private static final LocalDate DATE = LocalDate.of(2026, 12, 21);

    @Test
    void 종료_시각_전이면_취소된다() {
        Reservation reservation = reservation();
        reservation.cancel(LocalDateTime.of(DATE, LocalTime.of(10, 59, 59)));

        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CANCELED);
        assertThat(reservation.getCanceledAt()).isEqualTo(LocalDateTime.of(DATE, LocalTime.of(10, 59, 59)));
    }

    @Test
    void 종료_시각이_되었거나_지났으면_ALREADY_ENDED로_거절한다() {
        assertEnded(LocalDateTime.of(DATE, LocalTime.of(11, 0)));
        assertEnded(LocalDateTime.of(DATE.plusDays(1), LocalTime.of(9, 0)));
    }

    @Test
    void 이미_취소된_예약은_종료_여부보다_ALREADY_CANCELED가_먼저다() {
        Reservation reservation = reservation();
        reservation.cancel(LocalDateTime.of(DATE, LocalTime.of(9, 0)));

        assertThatThrownBy(() -> reservation.cancel(LocalDateTime.of(DATE, LocalTime.of(12, 0))))
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.ALREADY_CANCELED);
    }

    private static void assertEnded(LocalDateTime now) {
        Reservation reservation = reservation();
        assertThatThrownBy(() -> reservation.cancel(now))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.ALREADY_ENDED);
        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.RESERVED);
    }

    // 회의실은 취소 규칙과 관계없으므로 null로 둔다.
    private static Reservation reservation() {
        return Reservation.create(null, DATE, LocalTime.of(10, 0), LocalTime.of(11, 0), "홍길동", "hash");
    }
}
