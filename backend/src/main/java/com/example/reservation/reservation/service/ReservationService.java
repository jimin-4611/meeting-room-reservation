package com.example.reservation.reservation.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;
import com.example.reservation.reservation.domain.Reservation;
import com.example.reservation.reservation.domain.ReservationStatus;
import com.example.reservation.reservation.domain.ReservationTimePolicy;
import com.example.reservation.reservation.dto.ReservationCancelResponse;
import com.example.reservation.reservation.dto.ReservationCreateRequest;
import com.example.reservation.reservation.dto.ReservationResponse;
import com.example.reservation.reservation.repository.ReservationRepository;
import com.example.reservation.room.domain.Room;
import com.example.reservation.room.repository.RoomRepository;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final RoomRepository roomRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public ReservationService(ReservationRepository reservationRepository, RoomRepository roomRepository,
                              PasswordEncoder passwordEncoder, Clock clock) {
        this.reservationRepository = reservationRepository;
        this.roomRepository = roomRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    /**
     * 회의실 행을 잠근 뒤 겹침을 검사하고 저장한다. 같은 회의실 요청은 이 잠금 때문에 차례로 처리된다.
     * READ COMMITTED: 잠금을 기다린 뒤의 겹침 조회가 앞 요청이 커밋한 예약을 반드시 보도록 한다.
     * (REPEATABLE READ에서는 잠금 전에 만들어진 스냅샷이 남아 있으면 그 예약을 못 볼 수 있다.)
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ReservationResponse create(ReservationCreateRequest request) {
        ReservationTimePolicy.validate(request.date(), request.startTime(), request.endTime(),
                LocalDateTime.now(clock));

        // BCrypt 계산은 느리므로 잠금을 얻기 전에 끝내서 잠금 보유 시간을 줄인다.
        String passwordHash = passwordEncoder.encode(request.password());

        Room room = roomRepository.findByIdForUpdate(request.roomId())
                .orElseThrow(() -> new BusinessException(ErrorCode.ROOM_NOT_FOUND));

        boolean overlapping = reservationRepository.existsOverlapping(room.getId(), request.date(),
                request.startTime(), request.endTime(), ReservationStatus.RESERVED);
        if (overlapping) {
            throw new BusinessException(ErrorCode.RESERVATION_CONFLICT);
        }

        Reservation reservation = Reservation.create(room, request.date(), request.startTime(),
                request.endTime(), request.reserverName(), passwordHash);
        return ReservationResponse.from(reservationRepository.save(reservation));
    }

    /**
     * date: 그 날짜만, from: 그 날짜부터 이후 전부, 둘 다 없으면 roomId의 전체 기간.
     * 조건 없이 전체를 돌려주지 않도록 date, from, roomId 중 하나는 있어야 한다.
     */
    @Transactional(readOnly = true)
    public List<ReservationResponse> find(LocalDate date, LocalDate from, Long roomId) {
        if (date != null && from != null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "date와 from은 함께 쓸 수 없습니다.");
        }
        if (date == null && from == null && roomId == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "date, from, roomId 중 하나는 입력해 주세요.");
        }
        if (roomId != null && !roomRepository.existsById(roomId)) {
            throw new BusinessException(ErrorCode.ROOM_NOT_FOUND);
        }

        ReservationStatus status = ReservationStatus.RESERVED;
        List<Reservation> reservations;
        if (roomId == null) {
            reservations = (date != null)
                    ? reservationRepository.findAllByDate(date, status)
                    : reservationRepository.findAllFrom(from, status);
        } else if (date != null) {
            reservations = reservationRepository.findAllByRoomAndDate(roomId, date, status);
        } else if (from != null) {
            reservations = reservationRepository.findAllByRoomFrom(roomId, from, status);
        } else {
            reservations = reservationRepository.findAllByRoom(roomId, status);
        }
        return reservations.stream().map(ReservationResponse::from).toList();
    }

    @Transactional
    public ReservationCancelResponse cancel(Long reservationId, String password) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESERVATION_NOT_FOUND));

        if (!passwordEncoder.matches(password, reservation.getPasswordHash())) {
            throw new BusinessException(ErrorCode.INVALID_PASSWORD);
        }

        reservation.cancel(LocalDateTime.now(clock));
        return ReservationCancelResponse.from(reservation);
    }
}
