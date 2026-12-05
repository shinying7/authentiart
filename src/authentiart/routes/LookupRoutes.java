package authentiart.routes;

import authentiart.exception.AuthentiArtException;
import authentiart.exception.FileTooLargeException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.UnsupportedFileTypeException;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.model.MediaItem;
import authentiart.util.AppConfig;
import authentiart.util.HashUtil;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

/**
 * Owner: B. Provenance Lookup: POST /api/lookup (no login needed). The body is the raw file;
 * it is hashed with SHA-256 and compared with every registered work.
 * Only who, when and the status are returned. The declared type and the AI result stay private.
 */
public class LookupRoutes {
    private final MediaManager media;
    private final UserManager users;

    public LookupRoutes(MediaManager media, UserManager users) {
        this.media = media;
        this.users = users;
    }

    public void register(HttpServer server) {
        server.createContext("/api/lookup", ex -> {
            try {
                if (!HttpUtil.isMethod(ex, "POST")) {
                    HttpUtil.sendJson(ex, 405,
                        "{\"ok\":false,\"error\":\"MethodNotAllowed\",\"message\":\"Wrong request method.\"}");
                    return;
                }

                byte[] data = HttpUtil.readBody(ex);     // too large: FileTooLargeException
                checkFile(data);

                String hash = HashUtil.sha256Hex(data);
                MediaItem item = media.findByHash(hash);

                if (item == null) {
                    HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"found\":false}");
                    return;
                }

                HttpUtil.sendJson(ex, 200,
                    "{\"ok\":true,\"found\":true"
                    + ",\"mediaId\":" + HttpUtil.jsonString(item.getId())
                    + ",\"creatorName\":" + HttpUtil.jsonString(users.getUsername(item.getCreatorId()))
                    + ",\"timestamp\":" + HttpUtil.jsonString(item.getTimestamp())
                    + ",\"status\":" + HttpUtil.jsonString(item.getStatus()) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });
    }

    /** Rejects empty files, unsupported types and files over the upload size limits. */
    private void checkFile(byte[] d)
            throws InvalidInputException, UnsupportedFileTypeException, FileTooLargeException {
        if (d == null || d.length == 0) {
            throw new InvalidInputException("Please choose a file to check.");
        }
        boolean png = d.length > 8 && (d[0] & 0xff) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G';
        boolean jpg = d.length > 4 && (d[0] & 0xff) == 0xFF && (d[1] & 0xff) == 0xD8 && (d[2] & 0xff) == 0xFF;
        boolean mp4 = d.length > 12 && d[4] == 'f' && d[5] == 't' && d[6] == 'y' && d[7] == 'p';

        if (!png && !jpg && !mp4) {
            throw new UnsupportedFileTypeException("Only JPG, JPEG, PNG and MP4 files can be checked.");
        }
        if ((png || jpg) && d.length > AppConfig.MAX_IMAGE_BYTES) {
            throw new FileTooLargeException("Images can be at most 10 MB.");
        }
        if (mp4 && d.length > AppConfig.MAX_VIDEO_BYTES) {
            throw new FileTooLargeException("Videos can be at most 50 MB.");
        }
    }
}