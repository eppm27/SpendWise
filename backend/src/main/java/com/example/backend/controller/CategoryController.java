package com.example.backend.controller;

import com.example.backend.dto.CategoryDTO;
import com.example.backend.repository.CategoryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    public CategoryController(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public ResponseEntity<List<CategoryDTO>> listCategories() {
        var categories = categoryRepository.findAll()
                .stream()
                .map(category -> new CategoryDTO(
                        Long.valueOf(category.getCategoryId()),
                        category.getCategoryName()))
                .sorted(Comparator.comparing(CategoryDTO::getName))
                .toList();

        return ResponseEntity.ok(categories);
    }
}
