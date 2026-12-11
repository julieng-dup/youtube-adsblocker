package net.julieng.adslab;
import java.text.Normalizer;
import java.util.Locale;
public final class Rules {
 private Rules(){}
 static String norm(CharSequence input){
  if(input==null)return "";
  return Normalizer.normalize(input.toString(),Normalizer.Form.NFD).replaceAll("\\p{M}","").toLowerCase(Locale.ROOT).replace('’','\'').trim().replaceAll("\\s+"," ");
 }
 public static boolean skip(CharSequence input){
  return norm(input).matches("^(ignorer( (la publicite|l'annonce|les annonces|les publicites))?|passer (la publicite|l'annonce)|skip( ads?| advertisement| video)?)( [0-9]+)?$");
 }
 public static boolean ad(CharSequence input){
  return norm(input).matches("^(publicite|annonce|ad)(\\s*[·:–-]?\\s*(\\d+\\s*(sur|of|/)\\s*\\d+|\\d+:\\d+))?$")
   || norm(input).matches("^(video publicitaire|advertisement|sponsorise|sponsored)$");
 }
 public static boolean canSeek(boolean ad,boolean advertised,long duration,long pos){
  return ad&&advertised&&duration>=3000&&duration<=120000&&pos>=0&&pos<duration-700;
 }
}
