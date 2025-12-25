package com.aiu.scrs.service;

import com.aiu.scrs.model.*;
import com.aiu.scrs.repository.*;
import com.aiu.scrs.dto.ComplaintDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ComplaintService {
    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final StatusHistoryRepository statusHistoryRepository;
    private final VoteRepository voteRepository;

    @Transactional
    public Complaint createComplaint(ComplaintDTO complaintDTO, Long studentId) {
        log.info("Creating new complaint for student ID: {}", studentId);

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with ID: " + studentId));

        ComplaintCategory category = categoryRepository.findById(complaintDTO.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found with ID: " + complaintDTO.getCategoryId()));

        Complaint complaint = new Complaint();
        complaint.setTitle(complaintDTO.getTitle());
        complaint.setDescription(complaintDTO.getDescription());
        complaint.setCategory(category);
        complaint.setStudent(student);
        complaint.setStatus(ComplaintStatus.NEW);
        complaint.setPriority(calculateInitialPriority());

        // Try to auto-assign based on department
        autoAssignComplaint(complaint, category);

        Complaint savedComplaint = complaintRepository.save(complaint);

        // Log status change
        logStatusChange(savedComplaint, null, ComplaintStatus.NEW, student, "Complaint created");

        log.info("Complaint created successfully with ID: {}", savedComplaint.getId());
        return savedComplaint;
    }

    @Transactional
    public Complaint updateStatus(Long complaintId, ComplaintStatus newStatus,
                                  Long userId, String notes) {
        log.info("Updating complaint {} status to {} by user {}",
                complaintId, newStatus, userId);

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        ComplaintStatus oldStatus = complaint.getStatus();
        complaint.setStatus(newStatus);

        if (newStatus == ComplaintStatus.RESOLUTION_ANNOUNCED) {
            complaint.setResolvedAt(LocalDateTime.now());
            complaint.setResolutionNotes(notes);
        } else if (newStatus == ComplaintStatus.CONFIRMED_BY_STUDENT) {
            complaint.setConfirmedByStudent(true);
        }

        Complaint updatedComplaint = complaintRepository.save(complaint);

        // Log status change
        logStatusChange(updatedComplaint, oldStatus, newStatus, user, notes);

        return updatedComplaint;
    }

    @Transactional
    public void voteForComplaint(Long complaintId, Long studentId, Integer voteValue) {
        log.info("Student {} voting {} for complaint {}", studentId, voteValue, complaintId);

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // Check if student has already voted
        voteRepository.findByComplaintIdAndStudentId(complaintId, studentId)
                .ifPresentOrElse(
                        existingVote -> {
                            existingVote.setValue(voteValue);
                            existingVote.setCreatedAt(LocalDateTime.now());
                            voteRepository.save(existingVote);
                            log.info("Updated existing vote for complaint {}", complaintId);
                        },
                        () -> {
                            Vote newVote = new Vote();
                            newVote.setComplaint(complaint);
                            newVote.setStudent(student);
                            newVote.setValue(voteValue);
                            voteRepository.save(newVote);
                            log.info("Created new vote for complaint {}", complaintId);
                        }
                );

        // Update complaint priority
        updateComplaintPriority(complaint);
    }

    private void updateComplaintPriority(Complaint complaint) {
        Double averageVote = voteRepository.findAverageValueByComplaintId(complaint.getId());
        Long voteCount = voteRepository.countByComplaintId(complaint.getId());

        if (averageVote != null && voteCount > 0) {
            // Priority formula: average vote * log(vote count + 1) * 100
            double priority = averageVote * Math.log(voteCount + 1) * 100;
            complaint.setPriority((int) priority);
            complaintRepository.save(complaint);
            log.debug("Updated priority for complaint {} to {}", complaint.getId(), priority);
        }
    }

    private void autoAssignComplaint(Complaint complaint, ComplaintCategory category) {
        Department department = category.getDepartment();
        if (department != null) {
            // Find staff from the same department
            List<User> departmentStaff = userRepository.findByRole(UserRole.STAFF);

            departmentStaff.stream()
                    .filter(staff -> staff.getIsActive())
                    .findFirst()
                    .ifPresent(staff -> {
                        complaint.setAssignedTo(staff);
                        complaint.setStatus(ComplaintStatus.ASSIGNED);
                        log.info("Auto-assigned complaint to staff: {}", staff.getFullName());
                    });
        }
    }

    private void logStatusChange(Complaint complaint, ComplaintStatus oldStatus,
                                 ComplaintStatus newStatus, User changedBy, String notes) {
        StatusHistory history = new StatusHistory();
        history.setComplaint(complaint);
        history.setOldStatus(oldStatus != null ? oldStatus.toString() : null);
        history.setNewStatus(newStatus.toString());
        history.setChangedBy(changedBy);
        history.setNotes(notes);
        history.setChangedAt(LocalDateTime.now());

        statusHistoryRepository.save(history);
        log.info("Status change logged: {} -> {} for complaint {}",
                oldStatus, newStatus, complaint.getId());
    }

    private Integer calculateInitialPriority() {
        // Base priority + some random factor to avoid ties
        return 10 + (int)(Math.random() * 20);
    }

    public List<Complaint> getComplaintsByStudent(Long studentId) {
        return complaintRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
    }

    public List<Complaint> getComplaintsByStatus(ComplaintStatus status) {
        return complaintRepository.findByStatusOrderByPriorityDesc(status);
    }

    public List<Complaint> getAllComplaintsOrderByPriority() {
        return complaintRepository.findAllOrderByPriority();
    }

    public Complaint getComplaintById(Long id) {
        return complaintRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));
    }
}