package authentiart.routes;

import authentiart.exception.AuthentiArtException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.UnauthorizedException;
import authentiart.manager.ChallengeManager;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.model.DetectionResult;
import authentiart.model.MediaItem;
import authentiart.model.User;
import authentiart.util.AppConfig;
import authentiart.util.AuthGuard;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Upload, analysis, works, certificate and gallery endpoints (see docs/API.md).
 *
 * Answer protection: a Human-or-AI work is also a Challenge question, so its labels are hidden
 * ("HIDDEN") from everyone except its uploader, administrators and users who already answered it.
 * Otherwise the Challenge could be won by reading the Gallery.
 */
public class MediaRoutes {
    private final MediaManager media;
    private final UserManager users;
    private final ChallengeManager challenge;

    public MediaRoutes(MediaManager media, UserManager users, ChallengeManager challenge) {
        this.media = media;
        this.users = users;
        this.challenge = challenge;
    }

    public void register(HttpServer server) {
        server.createContext("/api/upload/frame", ex -> {
            try {
                requirePost(ex);
                User user = AuthGuard.require(ex, users, "CREATOR");
                MediaItem item = ownedWork(user, HttpUtil.queryParam(ex, "mediaId"));
                int index = parseIndex(HttpUtil.queryParam(ex, "index"));
                byte[] body = HttpUtil.readBody(ex);
                try {
                    media.addFrame(item.getId(), index, body);
                } catch (IllegalArgumentException e) {
                    throw new InvalidInputException(e.getMessage());
                }
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"received\":" + (index + 1) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/upload", ex -> {
            try {
                requirePost(ex);
                User user = AuthGuard.require(ex, users, "CREATOR");
                String filename = HttpUtil.queryParam(ex, "filename");
                String declared = HttpUtil.queryParam(ex, "declared");
                if (filename == null || filename.trim().length() == 0) {
                    throw new InvalidInputException("The file name is missing.");
                }
                if (declared == null || !(declared.equals("HUMAN") || declared.equals("AI") || declared.equals("AI_ASSISTED"))) {
                    throw new InvalidInputException("Say how the work was made: Human-made, AI-generated or AI-assisted.");
                }
                byte[] body = HttpUtil.readBody(ex);
                MediaItem item = media.upload(user.getId(), filename, declared, body);
                boolean needsFrames = item.getMediaType().equals("VIDEO");
                String message;
                if (needsFrames) {
                    message = "Video saved. Capturing frames for analysis.";
                } else if (item.getStatus().equals("VERIFIED")) {
                    message = "Registered and verified.";
                } else {
                    message = disputedMessage();
                }
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"mediaId\":" + HttpUtil.jsonString(item.getId())
                        + ",\"mediaType\":" + HttpUtil.jsonString(item.getMediaType())
                        + ",\"status\":" + HttpUtil.jsonString(item.getStatus())
                        + ",\"needsFrames\":" + needsFrames
                        + ",\"message\":" + HttpUtil.jsonString(message) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/analyze", ex -> {
            try {
                requirePost(ex);
                User user = AuthGuard.require(ex, users, "CREATOR");
                MediaItem item = ownedWork(user, HttpUtil.queryParam(ex, "mediaId"));
                try {
                    item = media.analyzeVideo(item.getId());
                } catch (IllegalArgumentException e) {
                    throw new InvalidInputException(e.getMessage());
                }
                String message = item.getStatus().equals("VERIFIED") ? "Registered and verified." : disputedMessage();
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"mediaId\":" + HttpUtil.jsonString(item.getId())
                        + ",\"status\":" + HttpUtil.jsonString(item.getStatus())
                        + ",\"detectedLabel\":" + HttpUtil.jsonString(item.getDetectedLabel())
                        + ",\"confidence\":" + item.getConfidence()
                        + ",\"message\":" + HttpUtil.jsonString(message) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/media/mine", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                MediaItem[] mine = media.getByCreator(user.getId());
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"items\":" + summaries(mine, user) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/media/detail", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                MediaItem item = media.getById(String.valueOf(HttpUtil.queryParam(ex, "id")));
                if (item == null) {
                    throw new InvalidInputException("That work does not exist.");
                }
                if (!item.getStatus().equals("VERIFIED") && !isOwnerOrAdmin(user, item)) {
                    throw new UnauthorizedException("You cannot view this work.", 403);
                }
                StringBuilder json = new StringBuilder("{\"ok\":true,\"item\":");
                appendDetail(json, item, user);
                json.append('}');
                HttpUtil.sendJson(ex, 200, json.toString());
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/media/file", ex -> {
            try {
                MediaItem item = media.getById(String.valueOf(HttpUtil.queryParam(ex, "id")));
                if (item == null) {
                    throw new InvalidInputException("That work does not exist.");
                }
                if (!item.getStatus().equals("VERIFIED")) {
                    User user = AuthGuard.require(ex, users);
                    if (!isOwnerOrAdmin(user, item)) {
                        throw new UnauthorizedException("You cannot view this file.", 403);
                    }
                }
                File file = new File(AppConfig.UPLOADS_DIR, item.getStoredName());
                if (!file.isFile()) {
                    throw new InvalidInputException("The stored file is missing.");
                }
                sendFile(ex, file, contentType(item.getStoredName()));
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/media/certificate", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                MediaItem item = media.getById(String.valueOf(HttpUtil.queryParam(ex, "id")));
                if (item == null) {
                    throw new InvalidInputException("That work does not exist.");
                }
                if (!isOwnerOrAdmin(user, item)) {
                    throw new UnauthorizedException("Only the uploader can download the certificate.", 403);
                }
                byte[] text = media.getReportText(item.getId()).getBytes(StandardCharsets.UTF_8);
                ex.getResponseHeaders().set("Content-Disposition",
                        "attachment; filename=\"authentiart-" + item.getId() + ".txt\"");
                HttpUtil.sendBytes(ex, 200, "text/plain; charset=utf-8", text);
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        server.createContext("/api/gallery", ex -> {
            try {
                User viewer = optionalUser(ex);
                MediaItem[] items = media.getGallery();
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"items\":" + summaries(items, viewer) + "}");
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });
    }

    // ---------- helpers ----------

    private static void requirePost(HttpExchange ex) throws InvalidInputException {
        if (!HttpUtil.isMethod(ex, "POST")) {
            throw new InvalidInputException("Use POST for this request.");
        }
    }

    private static String disputedMessage() {
        return "Your declaration does not match the detection result, or the result is uncertain, "
                + "so the work was sent to an administrator for review.";
    }

    private static int parseIndex(String text) throws InvalidInputException {
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException e) {
            throw new InvalidInputException("The frame number is missing.");
        }
    }

    private MediaItem ownedWork(User user, String id) throws InvalidInputException, UnauthorizedException {
        MediaItem item = id == null ? null : media.getById(id);
        if (item == null) {
            throw new InvalidInputException("That work does not exist.");
        }
        if (!item.getCreatorId().equals(user.getId())) {
            throw new UnauthorizedException("This work belongs to another creator.", 403);
        }
        return item;
    }

    private static boolean isOwnerOrAdmin(User user, MediaItem item) {
        return user.getRole().equals("ADMIN") || item.getCreatorId().equals(user.getId());
    }

    private User optionalUser(HttpExchange ex) {
        try {
            return AuthGuard.require(ex, users);
        } catch (UnauthorizedException e) {
            return null;
        }
    }

    /** True when this viewer may see the labels of the work (see the class comment). */
    private boolean canSeeLabels(User viewer, MediaItem item) {
        String label = item.getFinalLabel();
        boolean challengeQuestion = item.getStatus().equals("VERIFIED") && (label.equals("HUMAN") || label.equals("AI"));
        if (!challengeQuestion) {
            return true;
        }
        if (viewer == null) {
            return false;
        }
        return isOwnerOrAdmin(viewer, item); //Testing only, after c done need to change back other code
    }

    private String summaries(MediaItem[] items, User viewer) {
        StringBuilder json = new StringBuilder("[");
        for (int i = items.length - 1; i >= 0; i--) {   // newest first
            appendSummary(json, items[i], viewer);
            if (i > 0) {
                json.append(',');
            }
        }
        return json.append(']').toString();
    }

    private void appendSummary(StringBuilder json, MediaItem item, User viewer) {
        boolean visible = viewer != null && isOwnerOrAdmin(viewer, item) || canSeeLabels(viewer, item);
        json.append("{\"id\":").append(HttpUtil.jsonString(item.getId()))
            .append(",\"mediaType\":").append(HttpUtil.jsonString(item.getMediaType()))
            .append(",\"originalName\":").append(HttpUtil.jsonString(visible ? item.getOriginalName() : "Work " + item.getId()))
            .append(",\"creatorName\":").append(HttpUtil.jsonString(users.getUsername(item.getCreatorId())))
            .append(",\"creatorHasBadge\":").append(media.hasBadge(item.getCreatorId()))
            .append(",\"labelsHidden\":").append(!visible)
            .append(",\"declared\":").append(HttpUtil.jsonString(visible ? item.getDeclared() : "HIDDEN"))
            .append(",\"detectedLabel\":").append(HttpUtil.jsonString(visible ? item.getDetectedLabel() : "HIDDEN"))
            .append(",\"confidence\":").append(visible ? item.getConfidence() : 0)
            .append(",\"status\":").append(HttpUtil.jsonString(item.getStatus()))
            .append(",\"finalLabel\":").append(HttpUtil.jsonString(visible ? item.getFinalLabel() : "HIDDEN"))
            .append(",\"timestamp\":").append(HttpUtil.jsonString(item.getTimestamp()))
            .append('}');
    }

    private void appendDetail(StringBuilder json, MediaItem item, User viewer) {
        boolean visible = isOwnerOrAdmin(viewer, item) || canSeeLabels(viewer, item);
        StringBuilder summary = new StringBuilder();
        appendSummary(summary, item, viewer);
        json.append(summary, 0, summary.length() - 1);   // reuse the summary without its closing brace
        DetectionResult r = media.getReport(item.getId());
        json.append(",\"hash\":").append(HttpUtil.jsonString(item.getHash()));
        if (visible && r != null) {
            json.append(",\"heuristicScore\":").append(r.getHeuristicScore())
                .append(",\"aiScore\":").append(r.getAiScore())
                .append(",\"aiProbability\":").append(r.getAiProbability())
                .append(",\"usedFallback\":").append(r.isUsedFallback())
                .append(",\"explanation\":").append(HttpUtil.jsonString(r.getExplanation()));
        } else {
            json.append(",\"heuristicScore\":0,\"aiScore\":0,\"aiProbability\":0,\"usedFallback\":false")
                .append(",\"explanation\":").append(HttpUtil.jsonString(
                        visible ? "No detection report is stored for this work."
                                : "The detection report is revealed after you answer this work in the Challenge."));
        }
        json.append('}');
    }

    private static String contentType(String name) {
        String lower = name.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".mp4")) return "video/mp4";
        return "application/octet-stream";
    }

    /** Sends a file, with simple single-range support so that browsers can seek inside videos. */
    private static void sendFile(HttpExchange ex, File file, String type) throws IOException {
        byte[] all = Files.readAllBytes(file.toPath());
        String range = HttpUtil.header(ex, "Range");
        ex.getResponseHeaders().set("Content-Type", type);
        ex.getResponseHeaders().set("Accept-Ranges", "bytes");
        ex.getResponseHeaders().set("Cache-Control", "private, max-age=60");
        if (range != null && range.startsWith("bytes=")) {
            try {
                String[] parts = range.substring(6).split("-", 2);
                int start = parts[0].length() == 0 ? 0 : Integer.parseInt(parts[0]);
                int end = parts.length < 2 || parts[1].length() == 0 ? all.length - 1 : Integer.parseInt(parts[1]);
                end = Math.min(end, all.length - 1);
                if (start <= end && start < all.length) {
                    ex.getResponseHeaders().set("Content-Range", "bytes " + start + "-" + end + "/" + all.length);
                    ex.sendResponseHeaders(206, end - start + 1);
                    try (OutputStream out = ex.getResponseBody()) {
                        out.write(all, start, end - start + 1);
                    }
                    return;
                }
            } catch (NumberFormatException e) {
                // fall through and send the whole file
            }
        }
        ex.sendResponseHeaders(200, all.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(all);
        }
    }
}
