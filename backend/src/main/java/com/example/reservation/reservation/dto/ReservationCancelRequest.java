package com.example.reservation.reservation.dto;

import jakarta.validation.constraints.NotBlank;

public record ReservationCancelRequest(
        @NotBlank(message = "예약 비밀번호를 입력해 주세요.")
        String password
) {
}
