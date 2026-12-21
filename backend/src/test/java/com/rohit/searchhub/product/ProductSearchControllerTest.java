package com.rohit.searchhub.product;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.rohit.searchhub.common.ApiExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class ProductSearchControllerTest {
    private ProductSearchService searchService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        searchService = mock(ProductSearchService.class);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ProductSearchController(searchService))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void rejectsPageAboveMaximumWithHttp400BeforeCallingService() throws Exception {
        mockMvc.perform(get("/api/products/search").param("page", "1001"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(searchService);
    }

    @Test
    void rejectsNegativePageWithHttp400BeforeCallingService() throws Exception {
        mockMvc.perform(get("/api/products/search").param("page", "-1"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(searchService);
    }

    @Test
    void rejectsPageAboveMaximumWithHttp400BeforeCallingServiceEvenWithOtherFilters() throws Exception {
        mockMvc.perform(get("/api/products/search")
                        .param("q", "alpha")
                        .param("category", "TOOLS")
                        .param("page", "1001")
                        .param("size", "20"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(searchService);
    }

    @Test
    void acceptsMaximumPageAndDelegatesToService() throws Exception {
        when(searchService.search(null, null, ProductSearchCriteria.MAX_PAGE, null))
                .thenReturn(new ProductSearchResponse(List.of(), ProductSearchCriteria.MAX_PAGE, 20, 0, 0));

        mockMvc.perform(get("/api/products/search").param("page",
                        Integer.toString(ProductSearchCriteria.MAX_PAGE)))
                .andExpect(status().isOk());

        verify(searchService).search(null, null, ProductSearchCriteria.MAX_PAGE, null);
    }
}
