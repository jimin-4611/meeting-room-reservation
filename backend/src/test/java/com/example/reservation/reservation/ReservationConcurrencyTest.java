package com.example.reservation.reservation;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import com.example.reservation.common.error.BusinessException;
import com.example.reservation.common.error.ErrorCode;
import com.example.reservation.reservation.domain.ReservationStatus;
import com.example.reservation.reservation.dto.ReservationCreateRequest;
import com.example.reservation.reservation.repository.ReservationRepository;
import com.example.reservation.reservation.service.ReservationService;

@SpringBootTest
@ActiveProfiles("test")
class ReservationConcurrencyTest {

    private static final LocalDate DATE = LocalDate.now(ZoneId.of("Asia/Seoul")).plusDays(7);

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private ReservationRepository reservationRepository;

    @BeforeEach
    void clean() {
        reservationRepository.deleteAll();
    }

    @Test
    void 같은_회의실_같은_시간_예약_20건이_동시에_오면_1건만_성공한다() throws Exception {
        Result result = runConcurrently(20, i -> request(1L, i));

        System.out.printf("[동시 예약 20건] 성공 %d건, 겹침 실패 %d건, 기타 %s%n",
                result.success.get(), result.conflict.get(), result.others);
        assertThat(result.others).isEmpty();
        assertThat(result.success.get()).isEqualTo(1);
        assertThat(result.conflict.get()).isEqualTo(19);
        assertThat(reservationRepository.findAllByRoomAndDate(1L, DATE, ReservationStatus.RESERVED)).hasSize(1);
    }

    @Test
    void 다른_회의실_요청은_서로_막지_않는다() throws Exception {
        Result result = runConcurrently(20, i -> request(i % 2 == 0 ? 1L : 2L, i));

        assertThat(result.others).isEmpty();
        assertThat(result.success.get()).isEqualTo(2);
        assertThat(result.conflict.get()).isEqualTo(18);
    }

    private ReservationCreateRequest request(long roomId, int index) {
        return new ReservationCreateRequest(roomId, DATE, LocalTime.of(10, 0), LocalTime.of(11, 0),
                "사용자" + index, "1234");
    }

    private Result runConcurrently(int count, java.util.function.IntFunction<ReservationCreateRequest> requests)
            throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(count);
        CountDownLatch ready = new CountDownLatch(count);
        CountDownLatch start = new CountDownLatch(1);
        Result result = new Result();
        List<Future<?>> futures = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            ReservationCreateRequest request = requests.apply(i);
            futures.add(executor.submit(() -> {
                ready.countDown();
                start.await();
                try {
                    reservationService.create(request);
                    result.success.incrementAndGet();
                } catch (BusinessException e) {
                    if (e.getErrorCode() == ErrorCode.RESERVATION_CONFLICT) {
                        result.conflict.incrementAndGet();
                    } else {
                        result.others.merge(e.getErrorCode().name(), 1, Integer::sum);
                    }
                } catch (RuntimeException e) {
                    result.others.merge(e.getClass().getSimpleName(), 1, Integer::sum);
                }
                return null;
            }));
        }

        assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
        start.countDown();
        for (Future<?> future : futures) {
            future.get(30, TimeUnit.SECONDS);
        }
        executor.shutdown();
        return result;
    }

    private static class Result {
        final AtomicInteger success = new AtomicInteger();
        final AtomicInteger conflict = new AtomicInteger();
        final ConcurrentHashMap<String, Integer> others = new ConcurrentHashMap<>();
    }
}
