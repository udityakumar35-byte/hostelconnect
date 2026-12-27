package com.example.hostelconnect.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.entity.Vehicle;
import com.example.hostelconnect.entity.VehicleAssignment;
import com.example.hostelconnect.repository.VehicleAssignmentRepository;
import com.example.hostelconnect.repository.VehicleRepository;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final VehicleAssignmentRepository assignmentRepository;

    public VehicleService(
            VehicleRepository vehicleRepository,
            VehicleAssignmentRepository assignmentRepository) {
        this.vehicleRepository = vehicleRepository;
        this.assignmentRepository = assignmentRepository;
    }

    public Vehicle createVehicle(Vehicle v) {
        String reg = v.getRegistrationNumber().trim().toUpperCase(Locale.ROOT);
        if (vehicleRepository.findByRegistrationNumberIgnoreCase(reg).isPresent()) {
            throw new RuntimeException("A vehicle with registration number " + reg + " already exists.");
        }
        v.setRegistrationNumber(reg);
        if (v.getStatus() == null || v.getStatus().isBlank()) {
            v.setStatus("AVAILABLE");
        } else {
            v.setStatus(v.getStatus().trim().toUpperCase(Locale.ROOT));
        }
        return vehicleRepository.save(v);
    }

    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAllByOrderByCreatedAtDesc();
    }

    public Vehicle updateVehicle(Long id, Vehicle updated) {
        Vehicle existing = vehicleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle not found"));

        if (updated.getRegistrationNumber() != null && !updated.getRegistrationNumber().isBlank()) {
            String reg = updated.getRegistrationNumber().trim().toUpperCase(Locale.ROOT);
            vehicleRepository.findByRegistrationNumberIgnoreCase(reg).ifPresent(other -> {
                if (!other.getId().equals(id)) {
                    throw new RuntimeException("Registration number already assigned to another vehicle.");
                }
            });
            existing.setRegistrationNumber(reg);
        }
        if (updated.getVehicleType() != null) existing.setVehicleType(updated.getVehicleType().trim());
        if (updated.getModelName() != null) existing.setModelName(updated.getModelName().trim());
        if (updated.getSeatingCapacity() != null) existing.setSeatingCapacity(updated.getSeatingCapacity());
        if (updated.getDriverName() != null) existing.setDriverName(updated.getDriverName().trim());
        if (updated.getDriverPhone() != null) existing.setDriverPhone(updated.getDriverPhone().trim());
        if (updated.getDriverLicense() != null) existing.setDriverLicense(updated.getDriverLicense().trim());
        if (updated.getStatus() != null) existing.setStatus(updated.getStatus().trim().toUpperCase(Locale.ROOT));
        if (updated.getNotes() != null) existing.setNotes(updated.getNotes());

        return vehicleRepository.save(existing);
    }

    public void deleteVehicle(Long id) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle not found"));
        vehicleRepository.delete(v);
    }

    public List<Vehicle> getAvailableVehiclesForSlot(LocalDate date, LocalTime startTime, LocalTime endTime, Integer passengers) {
        int minCapacity = passengers != null ? passengers : 1;
        LocalTime effectiveStart = startTime != null ? startTime : LocalTime.of(9, 0);
        LocalTime effectiveEnd = endTime != null ? endTime : effectiveStart.plusHours(2);

        return vehicleRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(v -> !"MAINTENANCE".equalsIgnoreCase(v.getStatus()))
                .filter(v -> v.getSeatingCapacity() >= minCapacity)
                .filter(v -> date == null || !hasOverlappingBooking(v.getId(), date, effectiveStart, effectiveEnd))
                .toList();
    }

    public boolean hasOverlappingBooking(Long vehicleId, LocalDate date, LocalTime startTime, LocalTime endTime) {
        LocalTime reqStart = startTime;
        LocalTime reqEnd = endTime != null ? endTime : startTime.plusHours(2);
        if (!reqEnd.isAfter(reqStart)) {
            reqEnd = reqStart.plusHours(2);
        }

        List<VehicleAssignment> activeOnDate =
                assignmentRepository.findByVehicleIdAndTripDateAndStatus(vehicleId, date, "ACTIVE");

        for (VehicleAssignment existing : activeOnDate) {
            LocalTime exStart = existing.getStartTime();
            LocalTime exEnd = existing.getEndTime() != null ? existing.getEndTime() : exStart.plusHours(2);
            if (reqStart.isBefore(exEnd) && exStart.isBefore(reqEnd)) {
                return true;
            }
        }
        return false;
    }
}
