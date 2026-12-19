package com.example.reservation.reservation.repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.reservation.reservation.domain.Reservation;
import com.example.reservation.reservation.domain.ReservationStatus;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    // 종료 시각은 포함하지 않는다: 10:00~11:00과 11:00~12:00은 겹치지 않는다.
    @Query("""
            select count(r) > 0 from Reservation r
            where r.room.id = :roomId
              and r.reservationDate = :date
              and r.status = :status
              and r.startTime < :endTime
              and r.endTime > :startTime
            """)
    boolean existsOverlapping(@Param("roomId") Long roomId,
                              @Param("date") LocalDate date,
                              @Param("startTime") LocalTime startTime,
                              @Param("endTime") LocalTime endTime,
                              @Param("status") ReservationStatus status);

    @Query("""
            select r from Reservation r join fetch r.room
            where r.reservationDate = :date and r.status = :status
            order by r.room.id, r.startTime
            """)
    List<Reservation> findAllByDate(@Param("date") LocalDate date,
                                    @Param("status") ReservationStatus status);

    @Query("""
            select r from Reservation r join fetch r.room
            where r.room.id = :roomId and r.reservationDate = :date and r.status = :status
            order by r.startTime
            """)
    List<Reservation> findAllByRoomAndDate(@Param("roomId") Long roomId,
                                           @Param("date") LocalDate date,
                                           @Param("status") ReservationStatus status);

    @Query("""
            select r from Reservation r join fetch r.room
            where r.room.id = :roomId and r.status = :status
            order by r.reservationDate, r.startTime
            """)
    List<Reservation> findAllByRoom(@Param("roomId") Long roomId,
                                    @Param("status") ReservationStatus status);

    @Query("""
            select r from Reservation r join fetch r.room
            where r.reservationDate >= :from and r.status = :status
            order by r.reservationDate, r.startTime, r.room.id
            """)
    List<Reservation> findAllFrom(@Param("from") LocalDate from,
                                  @Param("status") ReservationStatus status);

    @Query("""
            select r from Reservation r join fetch r.room
            where r.room.id = :roomId and r.reservationDate >= :from and r.status = :status
            order by r.reservationDate, r.startTime
            """)
    List<Reservation> findAllByRoomFrom(@Param("roomId") Long roomId,
                                        @Param("from") LocalDate from,
                                        @Param("status") ReservationStatus status);
}
