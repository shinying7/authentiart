package authentiart.manager;

// to 1. Review disputed artwork
// 2. Add artworks source
//3. Validate labels
//4. Generate statistics

import authentiart.exception.AIServiceException;
import authentiart.exception.DuplicateUploadException;
import authentiart.exception.FileTooLargeException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.UnsupportedFileTypeException;
import authentiart.model.MediaItem;
import authentiart.model.User;

public class AdminManager {
    private final MediaManager mediaManager; // to handle artwork
    private UserManager users; // to access user information
    private ChallengeManager challenge; // challange-related info

    public AdminManager(MediaManager mediaManager) {
        this.mediaManager = mediaManager;
    }

    // for statistics
    public void setCollaborators(UserManager users, ChallengeManager challenge){
        this.users = users;
        this.challenge = challenge;
    }

    public MediaItem[] getDisputed(){
        return mediaManager.getByStatus("DISPUTED"); // get all disputed artworks
    }

    public void review(String mediaId, String decision) throws InvalidInputException{
        if (decision == null || !(decision.equals("HUMAN") || decision.equals("AI") || decision.equals("REJECT"))){
            throw new InvalidInputException("The decision must be HUMAN, AI or REJECT.");
        }

        MediaItem item = mediaId == null ? null : mediaManager.getById(mediaId); // prevents program from trying to search a null ID

        if (item == null){
            throw new InvalidInputException("That work does not exist.");
        }

        if (!"DISPUTED".equals(item.getStatus())){
            throw new InvalidInputException("Only disputed works can be reviewed.");
        }

        mediaManager.applyReview(mediaId, decision);
    }

    public MediaItem addKnown(String adminId, String filename, String label, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
                return mediaManager.addKnownItem(adminId, filename, label,data);
            }

            // true when the label is accepted by addKnown
            public static boolean isKnownLabel(String label){
                return label != null &&  (label.equalsIgnoreCase("HUMAN") || label.equalsIgnoreCase("AI"));
            }

            // to collect platform statisticcs and return them as a JSON string

            // to count how many creators and viewers are registered
            public String statsJson(){
                int creators = 0;
                int viewers = 0;

                User[] all = users.getAllUsers();

                // check their roles
                for (int i=0; i<all.length; i++){
                    if (all[i].getRole().equals("CREATOR")){
                        creators++;
                    } else if (all[i].getRole().equals("VIEWER")){
                        viewers++;
                    }
                }

                // Count artworks labeled as HUMAN and AI.
                int poolHuman = 0;
                int poolAi = 0;
                MediaItem[] pool = mediaManager.getChallengePool();

                for (int i = 0; i < pool.length; i++){
                    if (pool[i].getFinalLabel().equals("HUMAN")){
                        poolHuman++;
                    } else {
                        poolAi++;
                    }
                }
            
            // return all statistics as a JSON string
            return "{\"ok\":true,\"users\":" + all.length 
            + ",\"creators\":" + creators 
            + ",\"viewers\":" + viewers
            + ",\"media\":" + mediaManager.getItemCount()
            + ",\"verified\":" + mediaManager.getByStatus("VERIFIED").length
            + ",\"disputed\":" + mediaManager.getByStatus("DISPUTED").length
            + ",\"rejected\":" + mediaManager.getByStatus("REJECTED").length
            + ",\"pending\":" + mediaManager.getByStatus("PENDING").length
            + ",\"poolHuman\":" + poolHuman 
            + ",\"poolAi\":" + poolAi
            + ",\"challengeAnswers\":" + challenge.getTotalAnswers() + " }";
            }
}