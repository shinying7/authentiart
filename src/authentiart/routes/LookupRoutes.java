package authentiart.routes;

import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

/**
 * Owner: B. Provenance Lookup: POST /api/lookup (no login needed). The body is the raw file;
 * hash it with HashUtil, then call MediaManager.findByHash. See docs/API.md and docs/guides/B-auth.md.
 */
public class LookupRoutes {
    private final MediaManager media;
    private final UserManager users;

    public LookupRoutes(MediaManager media, UserManager users) {
        this.media = media;
        this.users = users;
    }

    public void register(HttpServer server) {
        HttpUtil.stub(server, "/api/lookup", "B");
    }
}
