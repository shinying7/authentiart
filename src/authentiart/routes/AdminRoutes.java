package authentiart.routes;

// Recieves request from the frontend and connects them to the appropriate manager methods

import authentiart.exception.AuthentiArtException;
import authentiart.exception.InvalidInputException;
import authentiart.manager.AdminManager;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.model.MediaItem;
import authentiart.util.AuthGuard;
import authentiart.model.User;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer; // allows applicatipn to create endpoints that can recieve requests

public class AdminRoutes{
    private final AdminManager admin;
    private final UserManager users;
    private final MediaManager media;

    public AdminRoutes(AdminManager admin, UserManager users, MediaManager media){
        this.admin = admin;
        this.users = users;
        this.media =media;
    }
    // Registers the admin endpoints
    public void register(HttpServer server){

        // endpoint to retrieve all disputed artworks
        server.createContext("/api/admin/disputed", ex  ->{
            try{
                // check whether the user has admin access
                AuthGuard.require(ex, users, "ADMIN");

                // Retrieve all disputed artworks from the admin manager
                MediaItem[] items = admin.getDisputed();

                // start building JSON response
                StringBuilder json = new StringBuilder("{\"ok\":true,\"items\":[");

                // go through each disputed artwork
                for (int i = 0; i < items.length; i++){
                    appendDisputed(json, items[i]);

                    // add a comma between items, but not after the last one
                    if (i < items.length - 1){
                        json.append(",");
                    }
                }
                // close the JSON array and send the response
                HttpUtil.sendJson(ex, 200, json.append("]}").toString());

            } catch (AuthentiArtException e){
                HttpUtil.sendError(ex, e);
            } catch (Exception e){
                HttpUtil.sendServerError(ex, e);
            }
        });

        // endpoint for admins to review disputed artworks
        server.createContext("/api/admin/review", ex ->{
            try{
                // check whether the user has admin access
                AuthGuard.require(ex, users, "ADMIN");

                // make sure the request uses POST
                requirePost(ex);

                // Retrieve the media ID and admin's decision
                String mediaId = HttpUtil.queryParam(ex, "mediaId");
                admin.review(mediaId, HttpUtil.queryParam(ex, "decision"));

                // Retrieve the updated artwork information
                MediaItem item = media.getById(mediaId);

                // send the updated status and final label to the frontend
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"status\":" + HttpUtil.jsonString(item.getStatus()) + ",\"finalLabel\":" + HttpUtil.jsonString(item.getFinalLabel()) + "}");

            } catch (AuthentiArtException e){
                HttpUtil.sendError(ex, e);
            } catch (Exception e){
                HttpUtil.sendServerError(ex, e);
            }
        });

        // endpoint for admins to add known source artworks
        server.createContext("/api/admin/addknown", ex ->{
            try {
                // check admin access and retrieve the admin's user information
                User adminUser = AuthGuard.require(ex, users, "ADMIN");

                // make sure the reques uses POST
                requirePost(ex);

                //Retrieve the artwork's label and filename
                String label = HttpUtil.queryParam(ex, "label");
                String filename = HttpUtil.queryParam(ex, "filename");

                // check whether the label is valid 
                if (!AdminManager.isKnownLabel(label)){
                    throw new InvalidInputException("The label must be HUMAN or AI");
                }

                // check whether a filename was provided
                if (filename == null || filename.trim().length() == 0){
                    throw new InvalidInputException("The file name is missing");
                }

                // Upload the artwork through AdminManager
                MediaItem item = admin.addKnown(adminUser.getId(), filename, label, HttpUtil.readBody(ex));

                // send the new artwork's Id back to frontend 
                HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"id\":" + HttpUtil.jsonString(item.getId()) + "}");
            } catch (AuthentiArtException e){
                HttpUtil.sendError(ex, e);
            } catch (Exception e){
                HttpUtil.sendServerError(ex, e);
            }
        });

        // endpoint to retrieve platform statistics
        server.createContext("/api/admin/stats", ex -> {
            try{
                // check whether the user has admin access
                AuthGuard.require(ex, users, "ADMIN");

                // retrieve and send the statistics 
                HttpUtil.sendJson(ex, 200, admin.statsJson());
    
            } catch (AuthentiArtException e){
                HttpUtil.sendError(ex, e);
            } catch (Exception e){
                HttpUtil.sendServerError (ex, e);
            }
        });
    }

    // check whether the request uses the POST method
    private static void requirePost(com.sun.net.httpserver.HttpExchange ex)
            throws InvalidInputException{
                if (!HttpUtil.isMethod(ex, "POST")){
                    throw new InvalidInputException("Use POST for this request");
                }
            }

    // adds the details of one disputed artwork to the JSON
    private void appendDisputed(StringBuilder json, MediaItem item){

        // retrieve the ai detection report
        authentiart.model.DetectionResult r = media.getReport(item.getId());

        // add the artwork info
        json.append("{\"id\":").append(HttpUtil.jsonString(item.getId())).append(",\"mediaType\":").append(HttpUtil.jsonString(item.getMediaType()))
    .append(",\"originalName\":").append(HttpUtil.jsonString(item.getOriginalName()))
    .append(",\"creatorName\":").append(HttpUtil.jsonString(users.getUsername(item.getCreatorId())))

    .append(",\"declared\":").append(HttpUtil.jsonString(item.getDeclared()))
    .append(",\"detectedLabel\":").append(HttpUtil.jsonString(item.getDetectedLabel()))
    .append(",\"confidence\":").append(item.getConfidence())
    .append(",\"status\":").append(HttpUtil.jsonString(item.getStatus()))

    .append(",\"finalLabel\":").append(HttpUtil.jsonString(item.getFinalLabel()))
    .append(",\"timestamp\":").append(HttpUtil.jsonString(item.getTimestamp()))
    .append(",\"hash\":").append(HttpUtil.jsonString(item.getHash()))
    .append(",\"timesShown\":").append(item.getTimesShown())
    .append(",\"timesWrong\":").append(item.getTimesWrong());

        // add ai detection details if a report exists
        if (r!= null){
            json.append(",\"aiProbability\":").append(r.getAiProbability())
            .append(",\"usedFallback\":").append(r.isUsedFallback())
            .append(",\"explanation\":").append(HttpUtil.jsonString(r.getExplanation()));
        }

        // close the JSON object for this artwork
        json.append("}");
    }
}