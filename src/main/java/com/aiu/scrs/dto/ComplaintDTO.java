// src/main/java/com/aiu/scrs/dto/ComplaintDTO.java
package com.aiu.scrs.dto;

import lombok.Data;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

@Data
public class ComplaintDTO {
    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title cannot exceed 200 characters")
    private String title;

    @NotBlank(message = "Description is required")
    @Size(min = 10, message = "Description must be at least 10 characters")
    private String description;

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    private String attachmentUrl; // For future file upload feature
}

