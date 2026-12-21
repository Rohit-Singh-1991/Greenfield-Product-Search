package com.rohit.searchhub.common;

import java.time.Instant;

/**
 * Stable error shape for invalid client requests.
 */
public record ApiError(String message, Instant timestamp) {
}
