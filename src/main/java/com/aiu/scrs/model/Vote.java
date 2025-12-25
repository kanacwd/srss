// src/main/java/com/aiu/scrs/model/Vote.java
package com.aiu.scrs.model;

import javax.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "votes", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"complaint_id", "student_id"})
})
@Data
public class Vote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "complaint_id")
    private Complaint complaint;

    @ManyToOne
    @JoinColumn(name = "student_id")
    private User student;

    @Column(name = "vote_value")
    private Integer value; // 1-5 stars

    private LocalDateTime createdAt = LocalDateTime.now();
}