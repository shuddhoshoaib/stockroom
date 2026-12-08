package com.example.inventory.controller;

import com.example.inventory.dto.Requests.UserRequest;
import com.example.inventory.dto.Responses.UserResponse;
import com.example.inventory.service.CurrentUserService;
import com.example.inventory.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN only (enforced in SecurityConfig). There is no DELETE: accounts are deactivated with PUT. */
@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;
    private final CurrentUserService currentUser;

    public UserController(UserService service, CurrentUserService currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<UserResponse> list(@RequestParam(required = false) String q, @RequestParam(required = false) Boolean active) { return service.list(q, active); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody UserRequest request) { return service.create(request); }

    @PutMapping("/{id}")
    public UserResponse update(@PathVariable Long id, @Valid @RequestBody UserRequest request) { return service.update(id, request, currentUser.require()); }
}
