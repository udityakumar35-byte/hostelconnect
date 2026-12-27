package com.example.hostelconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Room;

public interface RoomRepository extends JpaRepository<Room, Long> {
    List<Room> findByHostelId(Long hostelId);
    Optional<Room> findByHostelIdAndRoomNumber(Long hostelId, String roomNumber);
}
