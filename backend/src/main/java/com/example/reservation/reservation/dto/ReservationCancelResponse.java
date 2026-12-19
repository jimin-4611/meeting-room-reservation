package com.example.reservation.reservation.dto;

import java.time.LocalDateTime;

import com.example.reservation.reservation.domain.Reservation;
import com.example.reservation.reservation.domain.ReservationStatus;
import com.fasterxml.jackson.annotation.JsonFormat;

public record ReservationCancelResponse(
        Long id,
        ReservationStatus status,
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime canceledAt
) {

    public static ReservationCancelResponse from(Reservation reservation) {
        return new ReservationCancelResponse(
                reservation.getId(),
                reservation.getStatus(),
                reservation.getCanceledAt()
        );
    }
}
