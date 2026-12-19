package com.example.reservation.reservation.domain;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;
import com.example.reservation.room.domain.Room;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "reservation")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Column(name = "reservation_date", nullable = false)
    private LocalDate reservationDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "reserver_name", nullable = false, length = 50)
    private String reserverName;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status;

    // DB 기본값(CURRENT_TIMESTAMP)으로 채워지므로 JPA가 직접 넣거나 바꾸지 않는다.
    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "canceled_at")
    private LocalDateTime canceledAt;

    protected Reservation() {
    }

    private Reservation(Room room, LocalDate reservationDate, LocalTime startTime, LocalTime endTime,
                        String reserverName, String passwordHash) {
        this.room = room;
        this.reservationDate = reservationDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.reserverName = reserverName;
        this.passwordHash = passwordHash;
        this.status = ReservationStatus.RESERVED;
    }

    public static Reservation create(Room room, LocalDate reservationDate, LocalTime startTime, LocalTime endTime,
                                     String reserverName, String passwordHash) {
        return new Reservation(room, reservationDate, startTime, endTime, reserverName, passwordHash);
    }

    public void cancel(LocalDateTime now) {
        if (status == ReservationStatus.CANCELED) {
            throw new BusinessException(ErrorCode.ALREADY_CANCELED);
        }
        // 종료 시각이 되면 끝난 회의로 본다. 끝난 예약을 취소해도 비울 시간이 없고 기록만 바뀐다.
        if (!LocalDateTime.of(reservationDate, endTime).isAfter(now)) {
            throw new BusinessException(ErrorCode.ALREADY_ENDED);
        }
        this.status = ReservationStatus.CANCELED;
        // DATETIME 컬럼은 초 단위까지만 저장하므로 응답 값과 저장 값을 맞춘다.
        this.canceledAt = now.truncatedTo(ChronoUnit.SECONDS);
    }

    public Long getId() {
        return id;
    }

    public Room getRoom() {
        return room;
    }

    public LocalDate getReservationDate() {
        return reservationDate;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public String getReserverName() {
        return reserverName;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public ReservationStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getCanceledAt() {
        return canceledAt;
    }
}
