-- 회의실
CREATE TABLE IF NOT EXISTS room (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    name       VARCHAR(50)  NOT NULL,
    capacity   INT          NOT NULL,
    location   VARCHAR(100) NULL,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_room_name UNIQUE (name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 예약
CREATE TABLE IF NOT EXISTS reservation (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    room_id          BIGINT       NOT NULL,
    reservation_date DATE         NOT NULL,
    start_time       TIME         NOT NULL,
    end_time         TIME         NOT NULL,
    reserver_name    VARCHAR(50)  NOT NULL,
    password_hash    VARCHAR(100) NOT NULL,
    status           VARCHAR(20)  NOT NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    canceled_at      DATETIME     NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_reservation_room FOREIGN KEY (room_id) REFERENCES room (id),
    CONSTRAINT ck_reservation_time CHECK (start_time < end_time),
    CONSTRAINT ck_reservation_status CHECK (status IN ('RESERVED', 'CANCELED')),
    INDEX idx_reservation_room_date (room_id, reservation_date),
    INDEX idx_reservation_date (reservation_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
