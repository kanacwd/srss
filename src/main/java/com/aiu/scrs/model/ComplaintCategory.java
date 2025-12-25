package com.aiu.scrs.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import javax.persistence.*;

@Entity
@Table(name = "complaint_categories")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ComplaintCategory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    private ComplaintType type;

    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;
}

