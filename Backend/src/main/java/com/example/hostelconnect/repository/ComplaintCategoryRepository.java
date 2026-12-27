package com.example.hostelconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.ComplaintCategory;

public interface ComplaintCategoryRepository extends JpaRepository<ComplaintCategory, Long> {
    Optional<ComplaintCategory> findByNameIgnoreCase(String name);
    List<ComplaintCategory> findByActiveTrueOrderByNameAsc();
}
