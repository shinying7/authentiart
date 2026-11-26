package authentiart.server;

import authentiart.manager.AIDetector;
import authentiart.manager.AdminManager;
import authentiart.manager.ChallengeManager;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.routes.AdminRoutes;
import authentiart.routes.AuthRoutes;
import authentiart.routes.ChallengeRoutes;
import authentiart.routes.LookupRoutes;
import authentiart.routes.MediaRoutes;
import authentiart.util.AppConfig;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.File;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

/**
 * Owner: A. Starts the backend: creates the managers, loads the data, registers the routes and serves
 * the frontend files. Business logic never goes in this class; it belongs in the managers.
 * Run from the project root so the relative folders (data, frontend, uploads) are found.
 */
public class ApiServer {

    public static void main(String[] args) throws IOException {
        prepareFolders();

        AIDetector detector = new AIDetector();
        UserManager users = new UserManager();
        MediaManager media = new MediaManager(detector);
        ChallengeManager challenge = new ChallengeManager(media);
        AdminManager admin = new AdminManager(media);

        users.load();
        media.load();
        challenge.load();

        HttpServer server = HttpServer.create(new InetSocketAddress(AppConfig.PORT), 0);

        // Working example of a handler; copy this shape for real endpoints (see HttpUtil).
        server.createContext("/api/ping", ex -> {
            try {
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"message\":\"AuthentiArt backend is running\","
                        + "\"works\":" + media.getItemCount() + "}");
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        new AuthRoutes(users).register(server);
        new LookupRoutes(media, users).register(server);
        new MediaRoutes(media, users).register(server);
        new ChallengeRoutes(challenge, media, users).register(server);
        new AdminRoutes(admin, users).register(server);

        server.createContext("/", new StaticHandler());
        server.setExecutor(null);   // default single-thread executor: no thread-safety code needed

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            users.save();
            media.save();
            challenge.save();
            System.out.println("Data saved. Bye.");
        }));

        server.start();
        System.out.println("AuthentiArt is running at http://localhost:" + AppConfig.PORT);
    }

    /** Creates the working folders; on the very first run copies the sample data into data/ and uploads/. */
    private static void prepareFolders() throws IOException {
        File data = new File(AppConfig.DATA_DIR);
        if (!data.exists()) {
            File sample = new File(AppConfig.SAMPLE_DIR);
            if (sample.exists()) {
                System.out.println("First run: copying sample data from " + AppConfig.SAMPLE_DIR + "/");
                copyFolder(sample, data, ".txt");
                File sampleUploads = new File(sample, "uploads");
                if (sampleUploads.exists()) {
                    copyFolder(sampleUploads, new File(AppConfig.UPLOADS_DIR), null);
                }
            }
        }
        Files.createDirectories(Paths.get(AppConfig.DATA_DIR));
        Files.createDirectories(Paths.get(AppConfig.FRAMES_DIR));
        Files.createDirectories(Paths.get(AppConfig.CERT_DIR));
    }

    /**
     * Copies the files of a folder (not sub-folders). Uses File.listFiles, which returns an array.
     * When onlyExtension is not null, only files ending with it are copied (for example ".txt").
     */
    private static void copyFolder(File from, File to, String onlyExtension) throws IOException {
        Files.createDirectories(to.toPath());
        File[] files = from.listFiles();
        if (files == null) {
            return;
        }
        for (int i = 0; i < files.length; i++) {
            if (files[i].isFile() && (onlyExtension == null || files[i].getName().endsWith(onlyExtension))) {
                Files.copy(files[i].toPath(), new File(to, files[i].getName()).toPath(),
                        StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }

    /** Serves the files of the frontend folder. Unknown /api/ paths answer a JSON 404. */
    private static class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            try {
                String path = ex.getRequestURI().getPath();
                if (path.startsWith("/api/")) {
                    HttpUtil.sendJson(ex, 404, "{\"ok\":false,\"error\":\"NotFound\","
                            + "\"message\":\"Unknown API endpoint.\"}");
                    return;
                }
                if (path.equals("/")) {
                    path = "/index.html";
                }
                Path root = Paths.get(AppConfig.FRONTEND_DIR).toAbsolutePath().normalize();
                Path file = root.resolve(path.substring(1)).normalize();
                if (!file.startsWith(root)) {
                    HttpUtil.sendBytes(ex, 403, "text/plain; charset=utf-8", "Forbidden".getBytes());
                    return;
                }
                if (!Files.isRegularFile(file)) {
                    HttpUtil.sendBytes(ex, 404, "text/plain; charset=utf-8", "Page not found".getBytes());
                    return;
                }
                HttpUtil.sendBytes(ex, 200, contentType(file.getFileName().toString()), Files.readAllBytes(file));
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        }

        private String contentType(String name) {
            String lower = name.toLowerCase();
            if (lower.endsWith(".html")) return "text/html; charset=utf-8";
            if (lower.endsWith(".css")) return "text/css; charset=utf-8";
            if (lower.endsWith(".js")) return "application/javascript; charset=utf-8";
            if (lower.endsWith(".json")) return "application/json; charset=utf-8";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".ico")) return "image/x-icon";
            if (lower.endsWith(".mp4")) return "video/mp4";
            return "application/octet-stream";
        }
    }
}
