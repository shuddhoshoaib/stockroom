package com.example.inventory.service;

import com.example.inventory.dto.Requests.CategoryRequest;
import com.example.inventory.dto.Responses.CategoryResponse;
import com.example.inventory.entity.Category;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.CategoryRepository;
import com.example.inventory.repository.ProductRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CategoryService {
    private final CategoryRepository categories;
    private final ProductRepository products;

    public CategoryService(CategoryRepository categories, ProductRepository products) {
        this.categories = categories;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(String q, Boolean active) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return categories.findAll().stream()
                .filter(c -> active == null || c.isActive() == active)
                .filter(c -> needle.isEmpty() || (c.getName() + " " + (c.getDescription() == null ? "" : c.getDescription())).toLowerCase().contains(needle))
                .sorted(Comparator.comparing((Category c) -> c.getName().toLowerCase()))
                .map(this::view).toList();
    }

    public CategoryResponse create(CategoryRequest r) {
        String name = r.name().trim();
        ensureNameFree(name, null);
        return view(categories.save(new Category(name, r.description() == null ? "" : r.description().trim())));
    }

    public CategoryResponse update(Long id, CategoryRequest r) {
        Category c = find(id);
        String name = r.name().trim();
        ensureNameFree(name, id);
        c.setName(name);
        c.setDescription(r.description() == null ? "" : r.description().trim());
        if (r.active() != null) {
            if (!r.active() && c.isActive()) ensureUnused(c);
            c.setActive(r.active());
        }
        return view(categories.save(c));
    }

    /** "Delete" deactivates, and only when no active product still uses the category. */
    public void deactivate(Long id) {
        Category c = find(id);
        ensureUnused(c);
        c.deactivate();
        categories.save(c);
    }

    private void ensureUnused(Category c) {
        long n = products.countByCategoryIdAndActiveTrue(c.getId());
        if (n > 0) throw ApiException.conflict(c.getName() + " is used by " + n + " active product" + (n > 1 ? "s" : "") + ". Move them to another category first.");
    }

    private void ensureNameFree(String name, Long selfId) {
        categories.findByNameIgnoreCase(name).filter(o -> !o.getId().equals(selfId)).ifPresent(o -> {
            throw ApiException.conflict("A category with that name already exists.", Map.of("name", "Name already in use"));
        });
    }

    private Category find(Long id) { return categories.findById(id).orElseThrow(() -> ApiException.notFound("Category not found.")); }
    private CategoryResponse view(Category c) { return CategoryResponse.from(c, products.countByCategoryIdAndActiveTrue(c.getId())); }
}
