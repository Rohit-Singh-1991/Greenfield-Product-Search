package com.rohit.searchhub.common;

import java.time.Instant;

import com.rohit.searchhub.product.InvalidSearchException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Converts expected search validation failures into HTTP 400 responses.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(InvalidSearchException.class)
    public ResponseEntity<ApiError> handleInvalidSearch(InvalidSearchException exception) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ApiError(exception.getMessage(), Instant.now()));
    }
}
