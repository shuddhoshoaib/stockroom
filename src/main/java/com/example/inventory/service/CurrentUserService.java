package com.example.inventory.service;

import com.example.inventory.entity.UserAccount;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.UserRepository;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/** The signed-in user always comes from the server-side security context, never from the request body. */
@Service
public class CurrentUserService {
    private final UserRepository users;

    public CurrentUserService(UserRepository users) { this.users = users; }

    public UserAccount require() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || a instanceof AnonymousAuthenticationToken) {
            throw ApiException.unauthorized("Please sign in to continue.");
        }
        return users.findByEmailIgnoreCase(a.getName()).filter(UserAccount::isActive)
                .orElseThrow(() -> ApiException.unauthorized("Please sign in to continue."));
    }
}
