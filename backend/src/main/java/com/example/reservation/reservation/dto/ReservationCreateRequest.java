package com.example.reservation.reservation.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ReservationCreateRequest(
        @NotNull(message = "회의실을 선택해 주세요.")
        Long roomId,

        @NotNull(message = "예약 날짜를 입력해 주세요.")
        LocalDate date,

        @NotNull(message = "시작 시간을 입력해 주세요.")
        LocalTime startTime,

        @NotNull(message = "종료 시간을 입력해 주세요.")
        LocalTime endTime,

        @NotBlank(message = "예약자를 입력해 주세요.")
        @Size(max = 50, message = "예약자는 50자 이하로 입력해 주세요.")
        String reserverName,

        @NotNull(message = "예약 비밀번호를 입력해 주세요.")
        @Pattern(regexp = "\\d{4}", message = "예약 비밀번호는 숫자 4자리로 입력해 주세요.")
        String password
) {
}
