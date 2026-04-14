package com.stakelite.controller;

import com.stakelite.dto.BetRequest;
import com.stakelite.dto.BetResponse;
import com.stakelite.service.GameService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/games")
@RequiredArgsConstructor
public class GameController {

    private final GameService gameService;

    @PostMapping("/dice")
    public ResponseEntity<BetResponse> playDice(@AuthenticationPrincipal UserDetails user,
                                                 @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playDice(user.getUsername(), request));
    }

    @PostMapping("/coinflip")
    public ResponseEntity<BetResponse> playCoinFlip(@AuthenticationPrincipal UserDetails user,
                                                      @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playCoinFlip(user.getUsername(), request));
    }

    @PostMapping("/crash")
    public ResponseEntity<BetResponse> playCrash(@AuthenticationPrincipal UserDetails user,
                                                   @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playCrash(user.getUsername(), request));
    }

    @PostMapping("/roulette")
    public ResponseEntity<BetResponse> playRoulette(@AuthenticationPrincipal UserDetails user,
                                                      @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playRoulette(user.getUsername(), request));
    }

    @PostMapping("/slots")
    public ResponseEntity<BetResponse> playSlots(@AuthenticationPrincipal UserDetails user,
                                                   @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playSlots(user.getUsername(), request));
    }

    @PostMapping("/mines")
    public ResponseEntity<BetResponse> playMines(@AuthenticationPrincipal UserDetails user,
                                                   @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playMines(user.getUsername(), request));
    }

    @PostMapping("/plinko")
    public ResponseEntity<BetResponse> playPlinko(@AuthenticationPrincipal UserDetails user,
                                                    @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playPlinko(user.getUsername(), request));
    }

    @PostMapping("/wheel")
    public ResponseEntity<BetResponse> playWheel(@AuthenticationPrincipal UserDetails user,
                                                   @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playWheel(user.getUsername(), request));
    }

    @PostMapping("/hilo")
    public ResponseEntity<BetResponse> playHiLo(@AuthenticationPrincipal UserDetails user,
                                                  @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playHiLo(user.getUsername(), request));
    }

    @PostMapping("/keno")
    public ResponseEntity<BetResponse> playKeno(@AuthenticationPrincipal UserDetails user,
                                                  @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playKeno(user.getUsername(), request));
    }

    @PostMapping("/blackjack")
    public ResponseEntity<BetResponse> playBlackjack(@AuthenticationPrincipal UserDetails user,
                                                      @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playBlackjack(user.getUsername(), request));
    }

    @PostMapping("/tower")
    public ResponseEntity<BetResponse> playTower(@AuthenticationPrincipal UserDetails user,
                                                  @Valid @RequestBody BetRequest request) {
        return ResponseEntity.ok(gameService.playTower(user.getUsername(), request));
    }
}
