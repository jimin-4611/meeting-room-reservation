package com.example.reservation.reservation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.example.reservation.reservation.domain.Reservation;
import com.example.reservation.reservation.domain.ReservationStatus;
import com.example.reservation.reservation.repository.ReservationRepository;
import com.example.reservation.room.domain.Room;
import com.example.reservation.room.repository.RoomRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReservationApiTest {

    private static final LocalDate DATE = LocalDate.now(ZoneId.of("Asia/Seoul")).plusDays(7);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void clean() {
        reservationRepository.deleteAll();
    }

    // F1
    @Test
    void 회의실_목록은_1층_101호부터_10층_1010호까지_100개를_id_순서로_돌려준다() throws Exception {
        mockMvc.perform(get("/api/rooms"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(100)))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].name").value("회의실 101호"))
                .andExpect(jsonPath("$[0].capacity").value(4))
                .andExpect(jsonPath("$[0].location").value("1층"))
                .andExpect(jsonPath("$[4].name").value("회의실 105호"))
                .andExpect(jsonPath("$[4].capacity").value(6))
                .andExpect(jsonPath("$[8].capacity").value(10))
                .andExpect(jsonPath("$[9].name").value("회의실 110호"))
                .andExpect(jsonPath("$[9].capacity").value(20))
                .andExpect(jsonPath("$[10].name").value("회의실 201호"))
                .andExpect(jsonPath("$[10].location").value("2층"))
                .andExpect(jsonPath("$[99].id").value(100))
                .andExpect(jsonPath("$[99].name").value("회의실 1010호"))
                .andExpect(jsonPath("$[99].location").value("10층"));
    }

    // F2
    @Test
    void 예약을_등록하면_201과_예약_정보를_돌려주고_비밀번호는_포함하지_않는다() throws Exception {
        create(1, DATE, "10:00", "11:30", "1234")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.roomId").value(1))
                .andExpect(jsonPath("$.roomName").value("회의실 101호"))
                .andExpect(jsonPath("$.date").value(DATE.toString()))
                .andExpect(jsonPath("$.startTime").value("10:00"))
                .andExpect(jsonPath("$.endTime").value("11:30"))
                .andExpect(jsonPath("$.reserverName").value("홍길동"))
                .andExpect(jsonPath("$.status").value("RESERVED"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        assertThat(reservationRepository.findAll().get(0).getPasswordHash()).isNotEqualTo("1234");
    }

    @Test
    void 검증_규칙을_어기면_400과_종류별_코드를_돌려준다() throws Exception {
        create(1, DATE, "10:15", "11:00", "1234").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TIME"));
        create(1, DATE, "17:30", "18:30", "1234").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TIME"));
        create(1, DATE, "09:00", "13:30", "1234").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TIME"));
        create(1, DATE.minusDays(30), "10:00", "11:00", "1234").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PAST_TIME"))
                .andExpect(jsonPath("$.message").value("지난 날짜는 예약할 수 없습니다."));
        create(1, DATE, "10:00", "11:00", "12ab").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.message").value("예약 비밀번호는 숫자 4자리로 입력해 주세요."));

        mockMvc.perform(post("/api/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roomId": 1, "date": "%s", "startTime": "10:00", "endTime": "11:00", "password": "1234"}
                                """.formatted(DATE)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("예약자를 입력해 주세요."));

        mockMvc.perform(post("/api/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roomId": 1, "date": "%s", "startTime": "10시", "endTime": "11:00",
                                 "reserverName": "홍길동", "password": "1234"}
                                """.formatted(DATE)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));

        assertThat(reservationRepository.count()).isZero();
    }

    @Test
    void 없는_회의실이면_404_ROOM_NOT_FOUND를_돌려준다() throws Exception {
        create(999, DATE, "10:00", "11:00", "1234")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
    }

    // F5
    @Test
    void 같은_회의실의_겹치는_시간은_409로_거절한다() throws Exception {
        create(1, DATE, "10:00", "12:00", "1234").andExpect(status().isCreated());

        create(1, DATE, "11:00", "13:00", "1234")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RESERVATION_CONFLICT"))
                .andExpect(jsonPath("$.message").value("이미 예약된 시간입니다."));
        create(1, DATE, "09:00", "10:30", "1234").andExpect(status().isConflict());
        create(1, DATE, "10:30", "11:30", "1234").andExpect(status().isConflict());
        create(1, DATE, "09:00", "13:00", "1234").andExpect(status().isConflict());

        assertThat(reservationRepository.count()).isEqualTo(1);
    }

    @Test
    void 끝_시각과_시작_시각이_맞닿거나_회의실이나_날짜가_다르면_예약된다() throws Exception {
        create(1, DATE, "10:00", "11:00", "1234").andExpect(status().isCreated());

        create(1, DATE, "11:00", "12:00", "1234").andExpect(status().isCreated());
        create(1, DATE, "09:00", "10:00", "1234").andExpect(status().isCreated());
        create(2, DATE, "10:00", "11:00", "1234").andExpect(status().isCreated());
        create(1, DATE.plusDays(1), "10:00", "11:00", "1234").andExpect(status().isCreated());
    }

    // F3
    @Test
    void 날짜별_조회는_회의실과_시작_시간_순으로_돌려준다() throws Exception {
        create(2, DATE, "09:00", "10:00", "1234");
        create(1, DATE, "14:00", "15:00", "1234");
        create(1, DATE, "10:00", "11:00", "1234");
        create(1, DATE.plusDays(1), "10:00", "11:00", "1234");

        mockMvc.perform(get("/api/reservations").param("date", DATE.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].roomId").value(1))
                .andExpect(jsonPath("$[0].startTime").value("10:00"))
                .andExpect(jsonPath("$[1].roomId").value(1))
                .andExpect(jsonPath("$[1].startTime").value("14:00"))
                .andExpect(jsonPath("$[2].roomId").value(2));
    }

    @Test
    void 회의실별_조회는_날짜를_넣으면_그날만_빼면_전체를_돌려준다() throws Exception {
        create(1, DATE, "10:00", "11:00", "1234");
        create(1, DATE.plusDays(1), "09:00", "10:00", "1234");
        create(2, DATE, "10:00", "11:00", "1234");

        mockMvc.perform(get("/api/reservations").param("roomId", "1").param("date", DATE.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/reservations").param("roomId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].date").value(DATE.toString()))
                .andExpect(jsonPath("$[1].date").value(DATE.plusDays(1).toString()));
    }

    @Test
    void from을_주면_그_날짜부터_이후_예약을_날짜_시작_회의실_순으로_돌려준다() throws Exception {
        create(1, DATE.minusDays(1), "10:00", "11:00", "1234");
        create(2, DATE, "09:00", "10:00", "1234");
        create(1, DATE, "09:00", "10:00", "1234");
        create(3, DATE.plusDays(1), "13:00", "14:00", "1234");
        create(1, DATE, "15:00", "16:00", "1234");

        mockMvc.perform(get("/api/reservations").param("from", DATE.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].roomId").value(1))
                .andExpect(jsonPath("$[0].startTime").value("09:00"))
                .andExpect(jsonPath("$[1].roomId").value(2))
                .andExpect(jsonPath("$[2].startTime").value("15:00"))
                .andExpect(jsonPath("$[3].date").value(DATE.plusDays(1).toString()));

        mockMvc.perform(get("/api/reservations").param("from", DATE.toString()).param("roomId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].startTime").value("09:00"))
                .andExpect(jsonPath("$[1].startTime").value("15:00"));
    }

    @Test
    void 조회_조건이_없거나_형식이_틀리거나_없는_회의실이면_에러를_돌려준다() throws Exception {
        mockMvc.perform(get("/api/reservations"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mockMvc.perform(get("/api/reservations").param("date", DATE.toString()).param("from", DATE.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("date와 from은 함께 쓸 수 없습니다."));
        mockMvc.perform(get("/api/reservations").param("from", "12/21"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/reservations").param("date", "2026/12/21"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/reservations").param("roomId", "999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
    }

    // F4
    @Test
    void 비밀번호가_맞으면_취소하고_틀리면_403_이미_취소면_409를_돌려준다() throws Exception {
        long id = createdId(create(1, DATE, "10:00", "11:00", "1234"));

        cancel(id, "9999")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("INVALID_PASSWORD"));

        cancel(id, "1234")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.status").value("CANCELED"))
                .andExpect(jsonPath("$.canceledAt").isString());

        cancel(id, "1234")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_CANCELED"));

        cancel(99999, "1234")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESERVATION_NOT_FOUND"));
    }

    @Test
    void 종료된_예약은_비밀번호가_맞아도_409_ALREADY_ENDED로_취소하지_않는다() throws Exception {
        LocalDate yesterday = LocalDate.now(ZoneId.of("Asia/Seoul")).minusDays(1);
        Room room = roomRepository.findById(1L).orElseThrow();
        long id = reservationRepository.save(Reservation.create(room, yesterday, LocalTime.of(10, 0),
                LocalTime.of(11, 0), "홍길동", passwordEncoder.encode("1234"))).getId();

        cancel(id, "9999")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("INVALID_PASSWORD"));
        cancel(id, "1234")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_ENDED"))
                .andExpect(jsonPath("$.message").value("이미 종료된 예약은 취소할 수 없습니다."));

        assertThat(reservationRepository.findById(id).orElseThrow().getStatus())
                .isEqualTo(ReservationStatus.RESERVED);
    }

    @Test
    void 취소된_예약은_조회에서_빠지고_그_시간은_다시_예약할_수_있다() throws Exception {
        long id = createdId(create(1, DATE, "10:00", "11:00", "1234"));
        cancel(id, "1234").andExpect(status().isOk());

        mockMvc.perform(get("/api/reservations").param("date", DATE.toString()))
                .andExpect(jsonPath("$", hasSize(0)));

        create(1, DATE, "10:00", "11:00", "5678").andExpect(status().isCreated());
    }

    private ResultActions create(long roomId, LocalDate date, String start, String end, String password)
            throws Exception {
        return mockMvc.perform(post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"roomId": %d, "date": "%s", "startTime": "%s", "endTime": "%s",
                         "reserverName": "홍길동", "password": "%s"}
                        """.formatted(roomId, date, start, end, password)));
    }

    private ResultActions cancel(long id, String password) throws Exception {
        return mockMvc.perform(patch("/api/reservations/{id}/cancel", id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"password": "%s"}
                        """.formatted(password)));
    }

    private static long createdId(ResultActions result) throws Exception {
        String body = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }
}
