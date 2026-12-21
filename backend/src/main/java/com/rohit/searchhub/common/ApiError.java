package com.rohit.searchhub.common;

import java.time.Instant;

/** Consistent error body for rejected search requests. */
public record ApiError(String message, Instant timestamp) {}