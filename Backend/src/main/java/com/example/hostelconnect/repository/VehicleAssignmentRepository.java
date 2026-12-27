package com.example.hostelconnect.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.VehicleAssignment;

public interface VehicleAssignmentRepository extends JpaRepository<VehicleAssignment, Long> {
    List<VehicleAssignment> findAllByOrderByAssignedAtDesc();
    List<VehicleAssignment> findByVehicleIdAndTripDateAndStatus(Long vehicleId, LocalDate tripDate, String status);
    List<VehicleAssignment> findByVehicleRequestId(Long vehicleRequestId);
}
