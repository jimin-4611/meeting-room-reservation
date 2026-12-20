// 동시 예약 테스트: 같은 회의실, 같은 날짜·시간에 예약 요청 20건을 동시에 보낸다.
// 기대 결과: 201 Created 1건, 409 Conflict 19건. 다르면 임계값(thresholds) 실패로 k6가 0이 아닌 코드로 끝난다.
//
// 실행: docker compose --profile k6 run --rm k6
// 보고서: k6/results/summary.html(응답 코드별 결과), k6/results/dashboard.html(k6 내장 대시보드)
// 환경 변수: BASE_URL(기본 http://host.docker.internal:8080), ROOM_ID(기본 1),
//           START_TIME/END_TIME(기본 10:00~11:00), DATE(지정하지 않으면 setup에서 빈 날짜를 찾는다)
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://host.docker.internal:8080';
const ROOM_ID = Number(__ENV.ROOM_ID || 1);
const START_TIME = __ENV.START_TIME || '10:00';
const END_TIME = __ENV.END_TIME || '11:00';
const REQUESTS = 20;

// 이 테스트에서 409는 기대한 응답이다. k6 기본값은 4xx를 실패로 세어 http_req_failed가 90%로 보이므로 정상 응답으로 등록한다.
http.setResponseCallback(http.expectedStatuses(200, 201, 409));

const created = new Counter('reservation_created');   // 201
const conflict = new Counter('reservation_conflict'); // 409
const other = new Counter('reservation_other');       // 그 밖의 응답(503 잠금 대기 초과 등)

export const options = {
    scenarios: {
        concurrent_reservation: {
            executor: 'per-vu-iterations',
            vus: REQUESTS,
            iterations: 1,
            maxDuration: '30s',
        },
    },
    thresholds: {
        reservation_created: ['count==1'],
        reservation_conflict: [`count==${REQUESTS - 1}`],
        reservation_other: ['count==0'],
    },
};

function toDateString(date) {
    return date.toISOString().slice(0, 10);
}

// 다시 실행해도 결과가 같도록, 내일부터 하루씩 넘기며 이 회의실·시간이 비어 있는 첫 날짜를 고른다.
export function setup() {
    if (__ENV.DATE) {
        return { date: __ENV.DATE };
    }
    const tomorrow = new Date(Date.now() + 9 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000); // KST 기준 내일
    const res = http.get(`${BASE_URL}/api/reservations?roomId=${ROOM_ID}&from=${toDateString(tomorrow)}`);
    if (res.status !== 200) {
        fail(`예약 조회 실패: ${res.status} ${res.body}`);
    }
    const busy = new Set(
        res.json()
            .filter((r) => r.status === 'RESERVED' && r.startTime < END_TIME && r.endTime > START_TIME)
            .map((r) => r.date),
    );
    const day = new Date(tomorrow);
    while (busy.has(toDateString(day))) {
        day.setUTCDate(day.getUTCDate() + 1);
    }
    return { date: toDateString(day) };
}

export default function (data) {
    const payload = JSON.stringify({
        roomId: ROOM_ID,
        date: data.date,
        startTime: START_TIME,
        endTime: END_TIME,
        reserverName: `k6-user-${__VU}`,
        password: '1234',
    });
    const res = http.post(`${BASE_URL}/api/reservations`, payload, {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: 'POST /api/reservations' },
    });

    if (res.status === 201) {
        created.add(1);
    } else if (res.status === 409) {
        conflict.add(1);
    } else {
        other.add(1);
        console.error(`VU ${__VU}: 예상 밖 응답 ${res.status} ${res.body}`);
    }
    check(res, { '201 또는 409': (r) => r.status === 201 || r.status === 409 });
}

// 요청 20건은 0.3초 안에 끝나서, k6 내장 대시보드가 "데이터 부족"으로 HTML 내보내기를 건너뛴다.
// 대시보드를 켰을 때만 모든 요청이 끝난 뒤 잠시 기다려 수집 시간을 확보한다. 동시 요청 자체에는 영향이 없다.
export function teardown() {
    if (__ENV.K6_WEB_DASHBOARD === 'true') {
        sleep(Number(__ENV.DASHBOARD_WAIT_SECONDS || 3));
    }
}

function ms(data, stat) {
    const m = data.metrics.http_req_duration;
    return m && m.values[stat] !== undefined ? m.values[stat].toFixed(1) : '-';
}

function htmlReport(r) {
    const max = Math.max(r.created, r.conflict, r.other, 1);
    const bar = (label, value, color) => `
      <div class="row">
        <div class="label">${label}</div>
        <div class="track"><div class="bar" style="width:${(value / max) * 100}%;background:${color}"></div></div>
        <div class="value">${value}건</div>
      </div>`;
    const stat = (label, value) => `<div class="stat"><div class="k">${label}</div><div class="v">${value}<small>ms</small></div></div>`;
    return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>동시 예약 테스트 결과</title>
<style>
  body { margin: 0; padding: 40px 20px; background: #f5f6f8; color: #1f2328;
         font-family: -apple-system, "Segoe UI", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; }
  main { max-width: 760px; margin: 0 auto; }
  h1 { font-size: 24px; margin: 0 0 6px; }
  .sub { color: #656d76; margin: 0 0 24px; }
  .card { background: #fff; border: 1px solid #d8dee4; border-radius: 12px; padding: 24px; margin-bottom: 16px; }
  .card h2 { font-size: 16px; margin: 0 0 16px; }
  .verdict { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
  .badge { padding: 4px 12px; border-radius: 999px; color: #fff; font-size: 14px; }
  .pass { background: #1a7f37; } .fail { background: #cf222e; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 8px 24px; margin: 0; }
  dt { color: #656d76; } dd { margin: 0; font-weight: 500; }
  .row { display: grid; grid-template-columns: 130px 1fr 56px; align-items: center; gap: 12px; margin: 10px 0; }
  .label { font-size: 14px; }
  .track { background: #eef1f4; border-radius: 6px; height: 28px; overflow: hidden; }
  .bar { height: 100%; border-radius: 6px; }
  .value { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 12px; }
  .stat { background: #f6f8fa; border-radius: 8px; padding: 12px; }
  .stat .k { color: #656d76; font-size: 13px; }
  .stat .v { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .stat small { font-size: 13px; color: #656d76; margin-left: 2px; font-weight: 400; }
  .note { color: #656d76; font-size: 13px; margin: 12px 0 0; }
</style>
</head>
<body>
<main>
  <h1>동시 예약 테스트 결과</h1>
  <p class="sub">같은 회의실, 같은 시간에 예약 요청 ${REQUESTS}건을 동시에 보낸 결과 (k6, ${r.finishedAt})</p>

  <section class="card">
    <div class="verdict">
      <span class="badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? '통과' : '실패'}</span>
      <span>${r.created}건 성공, ${r.conflict + r.other}건 실패</span>
    </div>
    <p class="note">기대 결과: 201 Created 1건, 409 Conflict ${REQUESTS - 1}건, 그 밖의 응답 0건</p>
  </section>

  <section class="card">
    <h2>응답 코드별 건수</h2>
    ${bar('201 Created', r.created, '#1a7f37')}
    ${bar('409 Conflict', r.conflict, '#bf8700')}
    ${bar('그 밖의 응답', r.other, '#cf222e')}
  </section>

  <section class="card">
    <h2>응답 시간</h2>
    <div class="stats">
      ${stat('최소', r.min)}${stat('평균', r.avg)}${stat('중앙값', r.med)}${stat('p95', r.p95)}${stat('최대', r.max)}
    </div>
  </section>

  <section class="card">
    <h2>테스트 조건</h2>
    <dl>
      <dt>대상</dt><dd>POST ${BASE_URL}/api/reservations</dd>
      <dt>회의실</dt><dd>${ROOM_ID}번</dd>
      <dt>예약 시간</dt><dd>${r.date} ${START_TIME}~${END_TIME}</dd>
      <dt>동시 요청</dt><dd>VU ${REQUESTS}개 × 각 1회 (per-vu-iterations)</dd>
    </dl>
  </section>
</main>
</body>
</html>
`;
}

export function handleSummary(data) {
    const count = (name) => (data.metrics[name] ? data.metrics[name].values.count : 0);
    const r = {
        created: count('reservation_created'),
        conflict: count('reservation_conflict'),
        other: count('reservation_other'),
        date: data.setup_data ? data.setup_data.date : '-',
        min: ms(data, 'min'), avg: ms(data, 'avg'), med: ms(data, 'med'),
        p95: ms(data, 'p(95)'), max: ms(data, 'max'),
        finishedAt: new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ') + ' KST',
    };
    r.passed = r.created === 1 && r.conflict === REQUESTS - 1 && r.other === 0;

    const text = [
        '',
        '===== 동시 예약 테스트 결과 =====',
        `회의실 ${ROOM_ID}, ${r.date} ${START_TIME}~${END_TIME}, 요청 ${REQUESTS}건`,
        `201 Created : ${r.created}건`,
        `409 Conflict: ${r.conflict}건`,
        `그 밖의 응답: ${r.other}건`,
        `응답 시간: 평균 ${r.avg}ms, 최대 ${r.max}ms`,
        `판정: ${r.passed ? '통과 (1건 성공, 나머지 실패)' : '실패'}`,
        '',
    ].join('\n');

    const out = { stdout: text };
    if (__ENV.REPORT_PATH) {
        out[__ENV.REPORT_PATH] = htmlReport(r);
    }
    return out;
}
