package com.example.reservation.room.dto;

import com.example.reservation.room.domain.Room;

public record RoomResponse(
        Long id,
        String name,
        int capacity,
        String location
) {

    public static RoomResponse from(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getName(),
                room.getCapacity(),
                room.getLocation()
        );
    }
}
