package org.acjm.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;
import java.util.Map;

/** Format d'erreur normalisé (cahier des charges §9). Aucune stack trace n'est exposée. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(OffsetDateTime timestamp, int status, String code, String message, Map<String, String> details) {
    public static ApiError of(int status, String code, String message, Map<String, String> details) {
        return new ApiError(OffsetDateTime.now(), status, code, message, details);
    }
}
