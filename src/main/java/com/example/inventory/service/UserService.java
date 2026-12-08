package com.example.inventory.service;

import com.example.inventory.dto.Requests.UserRequest;
import com.example.inventory.dto.Responses.UserResponse;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.Role;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.UserRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public UserService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> list(String q, Boolean active) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return users.findAll().stream()
                .filter(u -> active == null || u.isActive() == active)
                .filter(u -> needle.isEmpty() || (u.getFullName() + " " + u.getEmail()).toLowerCase().contains(needle))
                .sorted(Comparator.comparing((UserAccount u) -> u.getFullName().toLowerCase()))
                .map(UserResponse::from).toList();
    }

    public UserResponse create(UserRequest r) {
        if (r.password() == null || r.password().length() < 8) throw ApiException.invalid("password", "Use at least 8 characters");
        String email = r.email().trim();
        ensureEmailFree(email, null);
        return UserResponse.from(users.save(new UserAccount(r.fullName().trim(), email, encoder.encode(r.password()), r.role())));
    }

    public UserResponse update(Long id, UserRequest r, UserAccount current) {
        UserAccount u = users.findById(id).orElseThrow(() -> ApiException.notFound("User not found."));
        if (r.password() != null && !r.password().isEmpty() && r.password().length() < 8) throw ApiException.invalid("password", "Use at least 8 characters");
        String email = r.email().trim();
        ensureEmailFree(email, id);
        if (u.getId().equals(current.getId()) && (Boolean.FALSE.equals(r.active()) || r.role() != Role.ADMIN)) {
            throw ApiException.conflict("You can't deactivate or demote your own account.");
        }
        u.setFullName(r.fullName().trim());
        u.setEmail(email);
        u.setRole(r.role());
        if (r.password() != null && !r.password().isEmpty()) u.setPasswordHash(encoder.encode(r.password()));
        if (r.active() != null) u.setActive(r.active());
        return UserResponse.from(users.save(u));
    }

    private void ensureEmailFree(String email, Long selfId) {
        users.findByEmailIgnoreCase(email).filter(o -> !o.getId().equals(selfId)).ifPresent(o -> {
            throw ApiException.conflict("That email is already in use.", Map.of("email", "Email already in use"));
        });
    }
}
