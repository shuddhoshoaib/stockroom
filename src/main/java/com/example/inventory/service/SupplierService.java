package com.example.inventory.service;

import com.example.inventory.dto.Requests.SupplierRequest;
import com.example.inventory.dto.Responses.SupplierResponse;
import com.example.inventory.entity.Supplier;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.SupplierRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class SupplierService {
    private final SupplierRepository suppliers;

    public SupplierService(SupplierRepository suppliers) { this.suppliers = suppliers; }

    @Transactional(readOnly = true)
    public List<SupplierResponse> list(String q, Boolean active) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return suppliers.findAll().stream()
                .filter(s -> active == null || s.isActive() == active)
                .filter(s -> needle.isEmpty() || (s.getName() + " " + nz(s.getPhone()) + " " + nz(s.getEmail()) + " " + nz(s.getAddress())).toLowerCase().contains(needle))
                .sorted(Comparator.comparing((Supplier s) -> s.getName().toLowerCase()))
                .map(SupplierResponse::from).toList();
    }

    public SupplierResponse create(SupplierRequest r) {
        String name = r.name().trim();
        ensureNameFree(name, null);
        return SupplierResponse.from(suppliers.save(new Supplier(name, nz(r.phone()).trim(), nz(r.email()).trim(), nz(r.address()).trim())));
    }

    public SupplierResponse update(Long id, SupplierRequest r) {
        Supplier s = find(id);
        String name = r.name().trim();
        ensureNameFree(name, id);
        s.setName(name);
        s.setPhone(nz(r.phone()).trim());
        s.setEmail(nz(r.email()).trim());
        s.setAddress(nz(r.address()).trim());
        if (r.active() != null) s.setActive(r.active());
        return SupplierResponse.from(suppliers.save(s));
    }

    public void deactivate(Long id) {
        Supplier s = find(id);
        s.deactivate();
        suppliers.save(s);
    }

    private void ensureNameFree(String name, Long selfId) {
        suppliers.findByNameIgnoreCase(name).filter(o -> !o.getId().equals(selfId)).ifPresent(o -> {
            throw ApiException.conflict("A supplier with that name already exists.", Map.of("name", "Name already in use"));
        });
    }

    private Supplier find(Long id) { return suppliers.findById(id).orElseThrow(() -> ApiException.notFound("Supplier not found.")); }
    private static String nz(String s) { return s == null ? "" : s; }
}
