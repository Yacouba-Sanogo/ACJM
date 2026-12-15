package org.acjm.common;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Limiteur en mémoire à fenêtre glissante (anti-spam, limitation des tentatives). */
public class RateLimiter {
    private final int maxEvents;
    private final long windowMillis;
    private final Clock clock;
    private final Map<String, Deque<Long>> events = new ConcurrentHashMap<>();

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
        Deque<Long> q = events.computeIfAbsent(key, k -> new ArrayDeque<>());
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
        Deque<Long> q = events.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            purge(q, now);
            q.addLast(now);
        }
    }

    public void reset(String key) {
        events.remove(key);
    }

    private void purge(Deque<Long> q, long now) {
        while (!q.isEmpty() && now - q.peekFirst() > windowMillis) q.pollFirst();
    }
}
