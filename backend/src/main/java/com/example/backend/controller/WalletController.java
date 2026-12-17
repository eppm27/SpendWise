package com.example.backend.controller;

import com.example.backend.model.*;
import com.example.backend.repository.*;
import com.example.backend.security.SessionUserResolver;
import com.example.backend.service.*;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
public class WalletController {
    private final SessionUserResolver users;
    private final CategoryRepository categories;
    private final RecurringExpenseScheduleRepository schedules;
    private final RecurringExpenseService recurring;
    private final AchievementRepository achievements;
    private final IncomeRepository income;
    private final ExpenseRecordService expenses;

    record Pocket(Integer id, String name) {}
    record Label(@NotBlank @Size(max=40) String name) {}
    record Deposit(@NotBlank @Size(max=80) String source, @NotNull @Pattern(regexp="AUD|USD|EUR|GBP") String currency,
            @NotNull @Positive @Digits(integer=10,fraction=2) BigDecimal amount, @NotNull LocalDate date) {}
    record Upcoming(Integer id, String category, String merchant, String description, String currency,
            BigDecimal amount, String frequency, LocalDate next, LocalDate anchor, LocalDate end) {}

    @GetMapping("/categories")
    public List<Pocket> list(HttpSession session) {
        return categories.findByOwnerIdIsNullOrOwnerIdOrderByCategoryId(users.getCurrentUser(session).getUser_id())
                .stream().map(c -> new Pocket(c.getCategoryId(), c.displayName())).toList();
    }

    @PostMapping("/categories")
    public Pocket create(@Valid @RequestBody Label input, HttpSession session) {
        var id = users.getCurrentUser(session).getUser_id();
        String name = input.name().trim();
        if (list(session).stream().anyMatch(c -> c.name().equalsIgnoreCase(name)) ||
                Set.of("__proto__", "constructor", "prototype", "all").contains(name.toLowerCase(Locale.ROOT)))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        Category c = new Category();
        c.setCategoryName(id + ":" + name.toLowerCase(Locale.ROOT));
        c.setOwnerId(id);
        c.setLabel(name);
        categories.save(c);
        return new Pocket(c.getCategoryId(), name);
    }

    @GetMapping("/income")
    public List<Income> listIncome(HttpSession session) {
        return income.findByOwnerIdOrderByDateDesc(users.getCurrentUser(session).getUser_id());
    }

    @PostMapping("/income")
    public Income deposit(@Valid @RequestBody Deposit input, HttpSession session) {
        var row = new Income();
        row.setOwnerId(users.getCurrentUser(session).getUser_id());
        row.setDate(input.date());
        row.setSource(input.source().trim());
        row.setCurrency(input.currency());
        row.setAmount(input.amount());
        return income.save(row);
    }

    @DeleteMapping("/income/{id}")
    public void remove(@PathVariable Long id, HttpSession session) {
        var owner = users.getCurrentUser(session).getUser_id();
        income.delete(income.findById(id).filter(r -> owner.equals(r.getOwnerId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    @GetMapping("/schedules")
    public List<Upcoming> upcoming(HttpSession session) {
        return schedules.findByUserOrderByNextRunDate(users.getCurrentUser(session)).stream()
                .map(s -> new Upcoming(s.getId(), s.getCategory().displayName(), s.getMerchant(), s.getDescription(),
                        s.getCurrency(), s.getAmount(), s.getFrequency().name(), s.getNextRunDate(), s.getStartDate(), s.getEndDate()))
                .toList();
    }

    @Transactional
    @DeleteMapping("/schedules/{id}")
    public void cancel(@PathVariable Integer id, HttpSession session) {
        var owner = users.getCurrentUser(session).getUser_id();
        schedules.findById(id).filter(s -> owner.equals(s.getUser().getUser_id()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        recurring.cancelSchedule(id);
    }

    @GetMapping("/stamps")
    public List<Achievement> stamps(HttpSession session) {
        users.getCurrentUser(session);
        return achievements.findAll();
    }

    @Transactional
    @PostMapping("/import")
    public void importRows(@RequestBody List<ExpenseRecord> rows, HttpSession session) {
        var id = users.getCurrentUser(session).getUser_id();
        if (rows.isEmpty() || rows.size() > 500) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        for (var row : rows) {
            row.setIsRecurring(false);
            expenses.createRecord(id, row);
        }
    }
}
