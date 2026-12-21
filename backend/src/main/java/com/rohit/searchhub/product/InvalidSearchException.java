package com.rohit.searchhub.product;

/**
 * Signals a client-side search validation error.
 */
public class InvalidSearchException extends RuntimeException {

    public InvalidSearchException(String message) {
        super(message);
    }
}
