package com.example.reservation.reservation.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.example.reservation.reservation.domain.Reservation;
import com.example.reservation.reservation.domain.ReservationStatus;
import com.fasterxml.jackson.annotation.JsonFormat;

public record ReservationResponse(
        Long id,
        Long roomId,
        String roomName,
        LocalDate date,
        @JsonFormat(pattern = "HH:mm") LocalTime startTime,
        @JsonFormat(pattern = "HH:mm") LocalTime endTime,
        String reserverName,
        ReservationStatus status
) {

    public static ReservationResponse from(Reservation reservation) {
        return new ReservationResponse(
                reservation.getId(),
                reservation.getRoom().getId(),
                reservation.getRoom().getName(),
                reservation.getReservationDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getReserverName(),
                reservation.getStatus()
        );
    }
}
