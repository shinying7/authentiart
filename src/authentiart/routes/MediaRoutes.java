package authentiart.routes;

import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

/**
 * Owner: A. Upload, analysis, works and gallery endpoints.
 * SKELETON: each line answers "501 not implemented". Replace a stub line with
 * server.createContext(path, handler) using the HANDLER PATTERN in HttpUtil. See docs/API.md.
 */
public class MediaRoutes {
    private final MediaManager media;
    private final UserManager users;

    public MediaRoutes(MediaManager media, UserManager users) {
        this.media = media;
        this.users = users;
    }

    public void register(HttpServer server) {
        HttpUtil.stub(server, "/api/upload", "A");
        HttpUtil.stub(server, "/api/upload/frame", "A");
        HttpUtil.stub(server, "/api/analyze", "A");
        HttpUtil.stub(server, "/api/media/mine", "A");
        HttpUtil.stub(server, "/api/media/detail", "A");
        HttpUtil.stub(server, "/api/media/file", "A");
        HttpUtil.stub(server, "/api/media/certificate", "A");
        HttpUtil.stub(server, "/api/gallery", "A");
    }
}
