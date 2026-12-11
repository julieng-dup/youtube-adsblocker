package net.julieng.adslab;
import android.accessibilityservice.AccessibilityService;
import android.content.ComponentName;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.ArrayDeque;
import java.util.List;

public final class YouTubeService extends AccessibilityService {
 private static final String YT="com.google.android.youtube";
 private final Handler h=new Handler(Looper.getMainLooper());
 private final Runnable scan=this::inspect;
 private boolean wasAd=false,wasSkip=false, speedSet=false;
 private long lastClick=0,lastMedia=0, lastDiag=0;
 private int retries=0;
 private long priorDuration=-1,priorPosition=-1;
 private MediaController spedController;
 private float oldSpeed=1f;
 @Override protected void onServiceConnected(){Local.log(this,"Accessibilité connectée");}
 @Override public void onAccessibilityEvent(AccessibilityEvent event){
  if(event.getPackageName()==null||!YT.contentEquals(event.getPackageName()))return;
  h.removeCallbacks(scan);h.postDelayed(scan,80);
 }
 @Override public void onInterrupt(){h.removeCallbacks(scan);restoreSpeed();}
 @Override public void onDestroy(){h.removeCallbacks(scan);restoreSpeed();super.onDestroy();}
 private static boolean owns(AccessibilityNodeInfo n){return n!=null&&n.getPackageName()!=null&&YT.contentEquals(n.getPackageName());}
 private static boolean skipNode(AccessibilityNodeInfo n){
  String id=n.getViewIdResourceName();
  boolean known=id!=null&&(id.endsWith(":id/skip_ad_button")||id.endsWith(":id/skip_ad_button_text")||id.endsWith(":id/ad_skip_button")||id.endsWith(":id/skip_button"));
  return n.isVisibleToUser()&&(known||Rules.skip(n.getText())||Rules.skip(n.getContentDescription()));
 }
 private static boolean adNode(AccessibilityNodeInfo n){
  if(!n.isVisibleToUser())return false;
  String id=n.getViewIdResourceName();
  return (id!=null&&(id.endsWith(":id/ad_badge")||id.endsWith(":id/ad_countdown")||id.endsWith(":id/ad_duration_remaining")||id.endsWith(":id/ad_info_text")))||Rules.ad(n.getText())||Rules.ad(n.getContentDescription());
 }
 private boolean click(AccessibilityNodeInfo n){
  for(int i=0;n!=null&&i<4;i++,n=n.getParent()){
   if(!owns(n)||!n.isVisibleToUser()||!n.isEnabled())return false;
   if(n.isClickable())return n.performAction(AccessibilityNodeInfo.ACTION_CLICK);
  }return false;
 }
 private void inspect(){
  AccessibilityNodeInfo root=getRootInActiveWindow();
  if(!owns(root)){
   if(wasAd)Local.log(this,"Sortie fenêtre YouTube");
   wasAd=false;wasSkip=false;retries=0;priorDuration=-1;priorPosition=-1;restoreSpeed();return;
  }
  boolean ad=false;AccessibilityNodeInfo skip=null;
  ArrayDeque<AccessibilityNodeInfo> q=new ArrayDeque<>();q.add(root);
  int count=0;
  while(!q.isEmpty()&&count++<650){
   AccessibilityNodeInfo n=q.removeFirst();if(!owns(n))continue;
   if(skipNode(n)&&skip==null)skip=n;
   if(adNode(n))ad=true;
   for(int i=0;i<n.getChildCount()&&q.size()<650;i++){AccessibilityNodeInfo child=n.getChild(i);if(child!=null)q.add(child);}
  }
  boolean visible=skip!=null;
  ad=ad||visible;
  if(ad!=wasAd){Local.log(this,ad?"Publicité détectée":"Fin du signal publicitaire");wasAd=ad;lastMedia=0;retries=0;priorDuration=-1;priorPosition=-1;}
  if(visible!=wasSkip){Local.log(this,visible?"Ignorer visible":"Ignorer absent");wasSkip=visible;retries=0;}
  long now=SystemClock.elapsedRealtime();
  if(visible&&Local.on(this,"skip")&&now-lastClick>=900&&retries<8){
   lastClick=now;retries++;Local.log(this,"Clic Ignorer "+retries+" accepté="+click(skip));
  }
  if(ad&&(Local.on(this,"seek")||Local.on(this,"speed")||Local.on(this,"probe"))) inspectSession(now,visible);
  else restoreSpeed();
  // Only maintain a short retry loop while a confirmed advertisement is in the foreground.
  if(ad&&(Local.on(this,"skip")||Local.on(this,"seek")||Local.on(this,"speed")||Local.on(this,"probe"))){
   h.removeCallbacks(scan);h.postDelayed(scan,500);
  }
 }
 private MediaController session(){
  try{
   MediaSessionManager m=getSystemService(MediaSessionManager.class);
   List<MediaController> sessions=m.getActiveSessions(new ComponentName(this,SessionAccess.class));
   for(MediaController c:sessions)if(YT.equals(c.getPackageName()))return c;
  }catch(SecurityException ignored){}
  return null;
 }
 private void inspectSession(long now,boolean skipVisible){
  MediaController c=session();
  if(c==null){if(now-lastDiag>3000){lastDiag=now;Local.log(this,"Session YouTube absente ou autorisation manquante");}restoreSpeed();return;}
  PlaybackState s=c.getPlaybackState();MediaMetadata m=c.getMetadata();
  if(s==null||m==null){if(now-lastDiag>3000){lastDiag=now;Local.log(this,"État ou métadonnées média absents");}restoreSpeed();return;}
  long duration=m.getLong(MediaMetadata.METADATA_KEY_DURATION),pos=s.getPosition(),actions=s.getActions();
  boolean canSeek=(actions&PlaybackState.ACTION_SEEK_TO)!=0;
  boolean canSpeed=Build.VERSION.SDK_INT>=29&&(actions&PlaybackState.ACTION_SET_PLAYBACK_SPEED)!=0;
  if(now-lastDiag>=1800){lastDiag=now;Local.log(this,"Session: durée="+duration+" ms position="+pos+" seek="+canSeek+" speed="+canSpeed);}
  if(duration!=priorDuration||(priorPosition>=2000&&pos>=0&&pos<700)){lastMedia=0;retries=0;}
  priorDuration=duration;priorPosition=pos;
  if(skipVisible||!Local.on(this,"speed")||!canSpeed)restoreSpeed();
  if(skipVisible||now-lastMedia<1500||!Rules.canSeek(true,canSeek||canSpeed,duration,pos))return;
  try{
   if(Local.on(this,"seek")&&canSeek){lastMedia=now;c.getTransportControls().seekTo(duration-150);Local.log(this,"seekTo envoyé (acceptation non confirmée)");}
   else if(Local.on(this,"speed")&&canSpeed&&Build.VERSION.SDK_INT>=29){
    lastMedia=now;if(!speedSet){oldSpeed=s.getPlaybackSpeed()>0?s.getPlaybackSpeed():1f;spedController=c;speedSet=true;}
    c.getTransportControls().setPlaybackSpeed(4f);Local.log(this,"Vitesse 4x demandée");
   }
  }catch(RuntimeException e){Local.log(this,"Commande média refusée: "+e.getClass().getSimpleName());}
 }
 private void restoreSpeed(){
  if(!speedSet)return;speedSet=false;
  try{if(Build.VERSION.SDK_INT>=29&&spedController!=null)spedController.getTransportControls().setPlaybackSpeed(oldSpeed);}catch(RuntimeException ignored){}
  spedController=null;Local.log(this,"Restauration vitesse demandée");
 }
}
