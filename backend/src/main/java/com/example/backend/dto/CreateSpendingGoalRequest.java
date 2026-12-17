package com.example.backend.dto;

import com.example.backend.model.GoalPeriod;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CreateSpendingGoalRequest {

    @NotNull
    private Integer categoryId;

    @NotNull
    private GoalPeriod period; // WEEKLY/MONTHLY/YEARLY

    @NotNull
    @Digits(integer=10, fraction=2)
    @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
    private BigDecimal targetAmount;

    @NotNull @Pattern(regexp="AUD|EUR|USD|GBP")
    private String currency = "AUD";
    @Size(max=80)
    private String goalName;
    private boolean rollover;
    private boolean confirmDuplicate = false;

    private LocalDate startDate;
    private LocalDate endDate;

    private boolean startNextPeriod;
}
