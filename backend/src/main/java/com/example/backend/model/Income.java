package com.example.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity @Getter @Setter
public class Income {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Integer ownerId;
    private String source;
    private String currency;
    @Column(precision=12,scale=2)
    private BigDecimal amount;
    private LocalDate date;
}
