package com.example.reservation.common.error;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "요청 값이 올바르지 않습니다."),
    INVALID_TIME(HttpStatus.BAD_REQUEST, "예약 시간이 올바르지 않습니다."),
    PAST_TIME(HttpStatus.BAD_REQUEST, "이미 지난 시간은 예약할 수 없습니다."),
    INVALID_PASSWORD(HttpStatus.FORBIDDEN, "예약 비밀번호가 일치하지 않습니다."),
    ROOM_NOT_FOUND(HttpStatus.NOT_FOUND, "회의실을 찾을 수 없습니다."),
    RESERVATION_NOT_FOUND(HttpStatus.NOT_FOUND, "예약을 찾을 수 없습니다."),
    RESERVATION_CONFLICT(HttpStatus.CONFLICT, "이미 예약된 시간입니다."),
    ALREADY_CANCELED(HttpStatus.CONFLICT, "이미 취소된 예약입니다."),
    ALREADY_ENDED(HttpStatus.CONFLICT, "이미 종료된 예약은 취소할 수 없습니다."),
    LOCK_TIMEOUT(HttpStatus.SERVICE_UNAVAILABLE, "다른 예약을 처리하고 있습니다. 잠시 후 다시 시도해 주세요."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "서버 오류가 발생했습니다.");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
