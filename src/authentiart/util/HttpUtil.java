package authentiart.util;

import authentiart.exception.AuthentiArtException;
import authentiart.exception.FileTooLargeException;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * Owner: A. Helpers for reading requests and writing JSON/bytes responses.
 *
 * HANDLER PATTERN (everyone uses this shape; see /api/ping in ApiServer for a working example):
 *
 *   server.createContext("/api/example", ex -> {
 *       try {
 *           User user = AuthGuard.require(ex, userManager, "CREATOR");   // permission check first
 *           String name = HttpUtil.queryParam(ex, "name");               // read parameters
 *           HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"name\":" + HttpUtil.jsonString(name) + "}");
 *       } catch (AuthentiArtException e) {
 *           HttpUtil.sendError(ex, e);                                   // our custom exceptions
 *       } catch (Exception e) {
 *           HttpUtil.sendServerError(ex, e);                             // anything unexpected
 *       }
 *   });
 */
public class HttpUtil {
    /** Largest request body accepted (a bit above the biggest allowed video). */
    public static final int MAX_BODY_BYTES = 60 * 1024 * 1024;

    /** Reads the whole request body into an exact-length byte array. */
    public static byte[] readBody(HttpExchange ex) throws IOException, FileTooLargeException {
        InputStream in = ex.getRequestBody();
        byte[] chunk = new byte[8192];
        byte[] data = new byte[65536];
        int size = 0;
        int read;
        while ((read = in.read(chunk)) != -1) {
            if (size + read > MAX_BODY_BYTES) {
                throw new FileTooLargeException("The uploaded data is too large.");
            }
            if (size + read > data.length) {
                int newLength = Math.max(data.length * 2, size + read);
                byte[] bigger = new byte[newLength];
                System.arraycopy(data, 0, bigger, 0, size);
                data = bigger;
            }
            System.arraycopy(chunk, 0, data, size, read);
            size += read;
        }
        byte[] exact = new byte[size];
        System.arraycopy(data, 0, exact, 0, size);
        return exact;
    }

    /** Returns the decoded value of a URL parameter, or null if it is missing. Parsed by hand (no Map). */
    public static String queryParam(HttpExchange ex, String name) {
        String query = ex.getRequestURI().getRawQuery();
        if (query == null) {
            return null;
        }
        String[] pairs = query.split("&");
        for (int i = 0; i < pairs.length; i++) {
            int equals = pairs[i].indexOf('=');
            String key = equals < 0 ? pairs[i] : pairs[i].substring(0, equals);
            if (URLDecoder.decode(key, StandardCharsets.UTF_8).equals(name)) {
                if (equals < 0) {
                    return "";
                }
                return URLDecoder.decode(pairs[i].substring(equals + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    /** Returns the first value of a request header, or null. */
    public static String header(HttpExchange ex, String name) {
        return ex.getRequestHeaders().getFirst(name);
    }

    public static boolean isMethod(HttpExchange ex, String method) {
        return ex.getRequestMethod().equalsIgnoreCase(method);
    }

    /** Wraps text as a JSON string literal with the needed escapes. null becomes "". */
    public static String jsonString(String text) {
        if (text == null) {
            return "\"\"";
        }
        StringBuilder out = new StringBuilder(text.length() + 2);
        out.append('"');
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            switch (c) {
                case '"':
                    out.append("\\\"");
                    break;
                case '\\':
                    out.append("\\\\");
                    break;
                case '\n':
                    out.append("\\n");
                    break;
                case '\r':
                    out.append("\\r");
                    break;
                case '\t':
                    out.append("\\t");
                    break;
                default:
                    if (c < 0x20) {
                        out.append(String.format("\\u%04x", (int) c));
                    } else {
                        out.append(c);
                    }
            }
        }
        out.append('"');
        return out.toString();
    }

    public static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        sendBytes(ex, status, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8));
    }

    public static void sendBytes(HttpExchange ex, int status, String contentType, byte[] bytes) throws IOException {
        ex.getResponseHeaders().set("Content-Type", contentType);
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }

    /** Answers with {"ok":false,"error":<exception class name>,"message":...}. */
    public static void sendError(HttpExchange ex, AuthentiArtException e) throws IOException {
        String json = "{\"ok\":false,\"error\":" + jsonString(e.getCode())
                + ",\"message\":" + jsonString(e.getMessage()) + "}";
        sendJson(ex, e.getHttpStatus(), json);
    }

    /** Answers 500 for unexpected problems; the details go to the server console only. */
    public static void sendServerError(HttpExchange ex, Exception e) throws IOException {
        e.printStackTrace();
        sendJson(ex, 500, "{\"ok\":false,\"error\":\"ServerError\","
                + "\"message\":\"Something went wrong on the server. Please try again.\"}");
    }

    /** Registers a placeholder endpoint that answers 501 until its owner implements it. */
    public static void stub(HttpServer server, String path, String owner) {
        server.createContext(path, ex -> sendJson(ex, 501, "{\"ok\":false,\"error\":\"NotImplemented\","
                + "\"message\":" + jsonString("Not implemented yet (owner: " + owner + ").") + "}"));
    }
}
