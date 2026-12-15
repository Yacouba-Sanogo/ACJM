package org.acjm.common;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Limiteur en mémoire à fenêtre glissante (anti-spam, limitation des tentatives).
 * Les clés expirées sont purgées périodiquement et leur nombre est plafonné, afin qu'un flot de
 * requêtes aux clés toutes différentes ne puisse pas épuiser la mémoire du serveur.
 */
public class RateLimiter {
    private final int maxEvents;
    private final long windowMillis;
    private final Clock clock;
    private final Map<String, Deque<Long>> events = new ConcurrentHashMap<>();
    private final AtomicInteger operations = new AtomicInteger();
    static final int MAX_KEYS = 50_000;
    private static final int SWEEP_EVERY = 500;

    public RateLimiter(int maxEvents, Duration window) {
        this(maxEvents, window, Clock.systemUTC());
    }

    public RateLimiter(int maxEvents, Duration window, Clock clock) {
        this.maxEvents = maxEvents;
        this.windowMillis = window.toMillis();
        this.clock = clock;
    }

    /** Enregistre un événement et retourne false si la limite est dépassée. */
    public boolean tryAcquire(String key) {
        long now = clock.millis();
        Deque<Long> q = bucket(key, now);
        synchronized (q) {
            purge(q, now);
            if (q.size() >= maxEvents) return false;
            q.addLast(now);
            return true;
        }
    }

    public boolean isBlocked(String key) {
        Deque<Long> q = events.get(key);
        if (q == null) return false;
        synchronized (q) {
            purge(q, clock.millis());
            return q.size() >= maxEvents;
        }
    }

    public void record(String key) {
        long now = clock.millis();
        Deque<Long> q = bucket(key, now);
        synchronized (q) {
            purge(q, now);
            q.addLast(now);
        }
    }

    public void reset(String key) {
        events.remove(key);
    }

    int size() { return events.size(); }

    private Deque<Long> bucket(String key, long now) {
        if (operations.incrementAndGet() % SWEEP_EVERY == 0 || events.size() >= MAX_KEYS) sweep(now);
        if (events.size() >= MAX_KEYS && !events.containsKey(key)) {
            // Saturation : on refuse de créer de nouvelles clés plutôt que de laisser grossir la table
            Deque<Long> full = new ArrayDeque<>();
            for (int i = 0; i < maxEvents; i++) full.add(now);
            return full;
        }
        return events.computeIfAbsent(key, k -> new ArrayDeque<>());
    }

    private void sweep(long now) {
        events.entrySet().removeIf(e -> {
            Deque<Long> q = e.getValue();
            synchronized (q) {
                purge(q, now);
                return q.isEmpty();
            }
        });
    }

    private void purge(Deque<Long> q, long now) {
        while (!q.isEmpty() && now - q.peekFirst() > windowMillis) q.pollFirst();
    }
}
