package net.julieng.adslab;
final class FacebookRules {
 private FacebookRules(){}
 static boolean sponsored(CharSequence s){return Rules.norm(s).matches("^(sponsorise(e)?|sponsored|publicite|advertisement)$");}
 static boolean skip(CharSequence s){return Rules.norm(s).matches("^(ignorer( (la publicite|l'annonce|les publicites|les annonces))?|passer (la publicite|l'annonce)|skip( ads?| this ad| advertisement)?)( [0-9]+)?$");}
 static boolean adClose(CharSequence s){return Rules.norm(s).matches("^(fermer|masquer|dismiss|hide|close)( (la publicite|l'annonce|le bandeau|ad|advertisement|banner|ad banner))$");}
 static boolean genericClose(CharSequence s){return Rules.norm(s).matches("^(fermer|close|dismiss|x|×)$");}
 static boolean reelControl(CharSequence s){return Rules.norm(s).matches("^(like reel|reel by .+|j'aime le reel|aimer le reel|reel de .+|original audio|audio original|comment on reel|commenter le reel|share reel|partager le reel)$");}
 static boolean reelHint(String s){return s!=null&&s.toLowerCase(java.util.Locale.ROOT).matches(".*(fbshorts|shortsviewer|reelsviewer|reel_viewer|reel_player|reels_player).*");}
 static boolean bannerHint(String s){return s!=null&&s.toLowerCase(java.util.Locale.ROOT).matches(".*(shortsbannerad|ad_banner|banner_ad|ad_overlay|overlay_ad|sponsored_banner|ad_sticker).*");}
 static boolean canSwipe(boolean reel,boolean sponsored,boolean overlay,boolean skip){return reel&&sponsored&&!overlay&&!skip;}
}
