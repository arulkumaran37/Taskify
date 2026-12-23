package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.config.AiProperties;
import com.taskify.backend.exception.AiServiceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
public class OllamaChatClient {

    private final RestClient ollamaRestClient;
    private final AiProperties aiProperties;
    private final ObjectMapper objectMapper;

    public OllamaChatClient(
        RestClient ollamaRestClient,
        AiProperties aiProperties,
        ObjectMapper objectMapper
    ) {
        this.ollamaRestClient = ollamaRestClient;
        this.aiProperties = aiProperties;
        this.objectMapper = objectMapper;
    }

    public String chat(String systemPrompt, String userContent, Map<String, Object> jsonSchema) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", aiProperties.getModel());
        payload.put("messages", List.of(
            Map.of("role", "system", "content", systemPrompt),
            Map.of("role", "user", "content", userContent)
        ));
        payload.put("stream", false);
        payload.put("think", false);
        payload.put("format", jsonSchema);
        payload.put("options", Map.of("temperature", 0));

        String responseBody;
        try {
            responseBody = ollamaRestClient.post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(String.class);
        } catch (ResourceAccessException ex) {
            if (isTimeout(ex)) {
                throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Ollama timed out after " + aiProperties.getTimeoutSeconds()
                        + " seconds. Please try again.",
                    ex
                );
            }
            throw new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Could not reach Ollama at " + aiProperties.getBaseUrl()
                    + ". Make sure Ollama is running and try again.",
                ex
            );
        } catch (RestClientResponseException ex) {
            handleHttpError(ex);
            return null;
        }

        return extractMessageContent(responseBody);
    }

    private String extractMessageContent(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "Ollama returned an empty response."
            );
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode errorNode = root.get("error");
            if (errorNode != null && errorNode.isTextual() && !errorNode.asText().isBlank()) {
                String msg = errorNode.asText();
                if (msg.toLowerCase(Locale.ENGLISH).contains("not found")) {
                    throw missingModelException(null);
                }
                throw new AiServiceException(HttpStatus.BAD_GATEWAY, "Ollama error: " + msg);
            }
            JsonNode contentNode = root.path("message").get("content");
            if (contentNode == null || !contentNode.isTextual() || contentNode.asText().isBlank()) {
                throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Ollama response did not contain message content."
                );
            }
            return contentNode.asText();
        } catch (AiServiceException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "Could not read response from Ollama.",
                ex
            );
        }
    }

    private void handleHttpError(RestClientResponseException ex) {
        String body = ex.getResponseBodyAsString();
        String lower = body != null ? body.toLowerCase(Locale.ENGLISH) : "";
        if (ex.getStatusCode().value() == 404 || lower.contains("not found")) {
            throw missingModelException(ex);
        }
        throw new AiServiceException(
            HttpStatus.BAD_GATEWAY,
            "Ollama returned HTTP " + ex.getStatusCode().value() + ".",
            ex
        );
    }

    private AiServiceException missingModelException(Throwable cause) {
        String model = aiProperties.getModel();
        return new AiServiceException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Ollama model '" + model + "' was not found. Pull it with: ollama pull " + model,
            cause
        );
    }

    private boolean isTimeout(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof HttpTimeoutException || current instanceof SocketTimeoutException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }
}
