package com.stakelite.controller;

import com.stakelite.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal UserDetails userDetails) {
        userService.deleteAccount(userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/me/activity")
    public ResponseEntity<Void> deleteActivity(@AuthenticationPrincipal UserDetails userDetails) {
        userService.deleteActivity(userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }
}
