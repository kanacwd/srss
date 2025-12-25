package com.aiu.scrs.controller;

import com.aiu.scrs.dto.ComplaintDTO;
import com.aiu.scrs.dto.ApiResponse;
import com.aiu.scrs.model.Complaint;
import com.aiu.scrs.model.ComplaintStatus;
import com.aiu.scrs.service.ComplaintService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import javax.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class ComplaintController {

    private final ComplaintService complaintService;

    @PostMapping
    public ResponseEntity<?> createComplaint(
            @Valid @RequestBody ComplaintDTO complaintDTO,
            @AuthenticationPrincipal Long userId) {
        log.info("Creating complaint by user: {}", userId);
        try {
            Complaint complaint = complaintService.createComplaint(complaintDTO, userId);
            return ResponseEntity.ok(new ApiResponse(true, "Complaint created successfully", complaint));
        } catch (Exception e) {
            log.error("Error creating complaint: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllComplaints(
            @RequestParam(required = false) ComplaintStatus status) {
        log.info("Fetching all complaints, status filter: {}", status);
        try {
            List<Complaint> complaints;
            if (status != null) {
                complaints = complaintService.getComplaintsByStatus(status);
            } else {
                complaints = complaintService.getAllComplaintsOrderByPriority();
            }
            return ResponseEntity.ok(new ApiResponse(true, "Complaints retrieved", complaints));
        } catch (Exception e) {
            log.error("Error fetching complaints: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyComplaints(@AuthenticationPrincipal Long userId) {
        log.info("Fetching complaints for user: {}", userId);
        try {
            List<Complaint> complaints = complaintService.getComplaintsByStudent(userId);
            return ResponseEntity.ok(new ApiResponse(true, "User complaints retrieved", complaints));
        } catch (Exception e) {
            log.error("Error fetching user complaints: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getComplaintById(@PathVariable Long id) {
        log.info("Fetching complaint: {}", id);
        try {
            Complaint complaint = complaintService.getComplaintById(id);
            return ResponseEntity.ok(new ApiResponse(true, "Complaint retrieved", complaint));
        } catch (Exception e) {
            log.error("Error fetching complaint: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateComplaintStatus(
            @PathVariable Long id,
            @RequestParam ComplaintStatus status,
            @RequestParam(required = false) String notes,
            @AuthenticationPrincipal Long userId) {
        log.info("Updating complaint {} status to {} by user {}", id, status, userId);
        try {
            Complaint complaint = complaintService.updateStatus(id, status, userId, notes);
            return ResponseEntity.ok(new ApiResponse(true, "Status updated successfully", complaint));
        } catch (Exception e) {
            log.error("Error updating status: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @PostMapping("/{id}/vote")
    public ResponseEntity<?> voteForComplaint(
            @PathVariable Long id,
            @RequestParam Integer voteValue,
            @AuthenticationPrincipal Long userId) {
        log.info("Voting for complaint {} with value {} by user {}", id, voteValue, userId);
        try {
            complaintService.voteForComplaint(id, userId, voteValue);
            return ResponseEntity.ok(new ApiResponse(true, "Vote recorded successfully", null));
        } catch (Exception e) {
            log.error("Error voting: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmResolution(
            @PathVariable Long id,
            @AuthenticationPrincipal Long userId) {
        log.info("Confirming resolution for complaint {} by user {}", id, userId);
        try {
            Complaint complaint = complaintService.updateStatus(
                    id, ComplaintStatus.CONFIRMED_BY_STUDENT, userId, "Student confirmed resolution");
            return ResponseEntity.ok(new ApiResponse(true, "Resolution confirmed", complaint));
        } catch (Exception e) {
            log.error("Error confirming resolution: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }
}