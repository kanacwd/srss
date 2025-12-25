package com.aiu.scrs.repository;

import com.aiu.scrs.model.Complaint;
import com.aiu.scrs.model.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Complaint> findByAssignedToIdOrderByPriorityDesc(Long staffId);
    List<Complaint> findByStatusOrderByPriorityDesc(ComplaintStatus status);

    @Query("SELECT c FROM Complaint c WHERE c.status IN :statuses ORDER BY c.priority DESC, c.createdAt ASC")
    List<Complaint> findByStatusesOrderByPriority(@Param("statuses") List<ComplaintStatus> statuses);

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.status = :status")
    Long countByStatus(@Param("status") ComplaintStatus status);

    @Query("SELECT c FROM Complaint c ORDER BY c.priority DESC, c.createdAt ASC")
    List<Complaint> findAllOrderByPriority();

    @Query("SELECT c FROM Complaint c WHERE c.student.id = :studentId AND c.status = :status")
    List<Complaint> findByStudentIdAndStatus(@Param("studentId") Long studentId,
                                             @Param("status") ComplaintStatus status);
}