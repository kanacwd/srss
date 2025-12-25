package com.aiu.scrs.repository;

// src/main/java/com/aiu/scrs/repository/VoteRepository.java
import com.aiu.scrs.model.Vote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {
    Optional<Vote> findByComplaintIdAndStudentId(Long complaintId, Long studentId);
    Long countByComplaintId(Long complaintId);
    Double findAverageValueByComplaintId(Long complaintId);
}