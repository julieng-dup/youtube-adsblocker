package net.julieng.adslab;
import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.ComponentName;
import android.graphics.Path;
import android.graphics.Rect;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;

public final class FacebookService extends AccessibilityService {
 private static final String FB="com.facebook.katana";
 private final Handler h=new Handler(Looper.getMainLooper());
 private boolean queued=false,gesturePending=false;
 private final Runnable scan=()->{queued=false;inspect();};
 private long lastScan=0,lastAction=0,lastMedia=0,activityHintUntil=0;
 private String lastState="",lastAttempt="";
 private int attempts=0;
 private void schedule(long delay){if(!queued){queued=true;h.postDelayed(scan,delay);}}
 @Override protected void onServiceConnected(){Local.log(this,"FB: accessibilité connectée");}
 @Override public void onAccessibilityEvent(AccessibilityEvent e){
  if(e.getPackageName()==null||!FB.contentEquals(e.getPackageName()))return;
  long now=SystemClock.elapsedRealtime();
  if(e.getEventType()==AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED){
   activityHintUntil=FacebookRules.reelHint(e.getClassName()==null?"":e.getClassName().toString())?now+120000:0;
  }
  schedule(Math.max(80,250-(now-lastScan)));
 }
 @Override public void onInterrupt(){h.removeCallbacks(scan);queued=false;activityHintUntil=0;}
 @Override public void onDestroy(){h.removeCallbacks(scan);queued=false;super.onDestroy();}
 private static boolean owns(AccessibilityNodeInfo n){return n!=null&&n.getPackageName()!=null&&FB.contentEquals(n.getPackageName());}
 private static boolean visible(AccessibilityNodeInfo n){return owns(n)&&n.isVisibleToUser();}
 private static Rect bounds(AccessibilityNodeInfo n){Rect r=new Rect();n.getBoundsInScreen(r);return r;}
 private static String id(AccessibilityNodeInfo n){String s=n.getViewIdResourceName();return s==null?"":s;}
 private static String cls(AccessibilityNodeInfo n){CharSequence s=n.getClassName();return s==null?"":s.toString();}
 private static boolean skip(AccessibilityNodeInfo n){return FacebookRules.skip(n.getText())||FacebookRules.skip(n.getContentDescription());}
 private static boolean sponsor(AccessibilityNodeInfo n){return FacebookRules.sponsored(n.getText())||FacebookRules.sponsored(n.getContentDescription());}
 private static boolean explicitClose(AccessibilityNodeInfo n){return FacebookRules.adClose(n.getText())||FacebookRules.adClose(n.getContentDescription());}
 private static boolean genericClose(AccessibilityNodeInfo n){return FacebookRules.genericClose(n.getText())||FacebookRules.genericClose(n.getContentDescription());}
 private static boolean cardSized(Rect r,Rect screen){return !r.isEmpty()&&r.height()<=screen.height()*0.43&&screen.contains(r);}
 private static boolean click(AccessibilityNodeInfo n,Rect limit){
  for(int depth=0;n!=null&&depth<3;depth++,n=n.getParent()){
   if(!visible(n)||!n.isEnabled()||!limit.contains(bounds(n)))return false;
   Rect r=bounds(n);if(r.isEmpty()||r.height()>limit.height()*0.25)return false;
   if(n.isClickable())return n.performAction(AccessibilityNodeInfo.ACTION_CLICK);
  }return false;
 }
 private static ArrayList<AccessibilityNodeInfo> nodes(AccessibilityNodeInfo root,int cap){
  ArrayList<AccessibilityNodeInfo> result=new ArrayList<>();ArrayDeque<AccessibilityNodeInfo> q=new ArrayDeque<>();q.add(root);
  while(!q.isEmpty()&&result.size()<cap){
   AccessibilityNodeInfo n=q.removeFirst();if(!owns(n))continue;result.add(n);
   for(int i=0;i<n.getChildCount()&&q.size()<cap;i++){AccessibilityNodeInfo c=n.getChild(i);if(c!=null)q.add(c);}
  }return result;
 }
 private void inspect(){
  lastScan=SystemClock.elapsedRealtime();
  if(!Local.on(this,"fb_probe")&&!Local.on(this,"fb_skip")&&!Local.on(this,"fb_close")&&!Local.on(this,"fb_swipe")&&!Local.on(this,"fb_media"))return;
  AccessibilityNodeInfo root=getRootInActiveWindow();
  if(!owns(root)){lastState="";lastAttempt="";attempts=0;activityHintUntil=0;return;}
  Rect screen=bounds(root);if(screen.width()<100||screen.height()<100)return;
  ArrayList<AccessibilityNodeInfo> markers=new ArrayList<>(),banners=new ArrayList<>();
  AccessibilityNodeInfo skipButton=null,closeButton=null;
  Rect closeScope=null;
  boolean overlay=false,videoContext=false;
  int reelControls=0;boolean reelId=lastScan<activityHintUntil;
  for(AccessibilityNodeInfo n:nodes(root,650)){
   if(!visible(n))continue;
   if(FacebookRules.reelHint(id(n))||FacebookRules.reelHint(cls(n)))reelId=true;
   if(FacebookRules.reelControl(n.getText())||FacebookRules.reelControl(n.getContentDescription()))reelControls++;
   if(id(n).matches("(?i).*(video_player|video_view|reel_player).*"))videoContext=true;
   if(sponsor(n))markers.add(n);
   if(FacebookRules.bannerHint(id(n))||FacebookRules.bannerHint(cls(n))){overlay=true;banners.add(n);}
   if(skip(n)&&skipButton==null)skipButton=n;
   if(explicitClose(n)&&closeButton==null){closeButton=n;closeScope=screen;overlay=true;}
  }
  boolean reel=reelId||reelControls>=2,ambiguous=false;
  // Generic close is eligible only inside a bounded ad-related container.
  for(AccessibilityNodeInfo marker:markers){
   AccessibilityNodeInfo p=marker;
   for(int depth=0;p!=null&&depth<5;depth++,p=p.getParent()){
    if(!visible(p)||!cardSized(bounds(p),screen))break;
    for(AccessibilityNodeInfo n:nodes(p,90)){
     if(visible(n)&&(explicitClose(n)||genericClose(n))){overlay=true;if(closeButton==null){closeButton=n;closeScope=bounds(p);}break;}
    }
    if(overlay&&closeButton!=null)break;
   }
   if(bounds(marker).centerY()>screen.top+screen.height()*0.70)ambiguous=true;
  }
  for(AccessibilityNodeInfo banner:banners)if(cardSized(bounds(banner),screen)){
   for(AccessibilityNodeInfo n:nodes(banner,100))if(visible(n)&&(explicitClose(n)||genericClose(n))){if(closeButton==null){closeButton=n;closeScope=bounds(banner);}break;}
  }
  boolean sponsored=!markers.isEmpty(),video=videoContext||reel;
  boolean skipVisible=skipButton!=null&&(video||sponsored)&&!overlay;
  boolean swipe=FacebookRules.canSwipe(reel,sponsored,overlay||ambiguous,skipVisible);
  String state="reel="+reel+" sponsor="+sponsored+" overlay="+overlay+" ambigu="+ambiguous+" skip="+skipVisible+" close="+(closeButton!=null);
  if(!state.equals(lastState)){lastState=state;lastAttempt="";attempts=0;Local.log(this,"FB: "+state);}
  if(Local.on(this,"fb_media")&&(video||skipVisible)&&lastScan-lastMedia>=3000){lastMedia=lastScan;mediaDiagnostic();}
  String action="";
  if(overlay&&closeButton!=null&&Local.on(this,"fb_close"))action="close";
  else if(skipVisible&&Local.on(this,"fb_skip"))action="skip";
  else if(swipe&&Local.on(this,"fb_swipe"))action="swipe";
  if(!action.isEmpty()&&!gesturePending&&lastScan-lastAction>=1800){
   if(!lastAttempt.equals(action)){lastAttempt=action;attempts=0;}
   if(attempts<(action.equals("swipe")?1:3)){
    lastAction=lastScan;attempts++;
    if(action.equals("swipe"))swipeUp(screen);
    else Local.log(this,"FB: "+action+" tentative "+attempts+" acceptée="+click(action.equals("close")?closeButton:skipButton,action.equals("close")?closeScope:screen));
   }
  }
  if(!action.isEmpty()&&!action.equals("swipe")&&attempts<3)schedule(650);
 }
 private void swipeUp(Rect r){
  if(!owns(getRootInActiveWindow()))return;
  Path p=new Path();float x=r.left+r.width()*0.48f;
  p.moveTo(x,r.top+r.height()*0.72f);p.lineTo(x,r.top+r.height()*0.24f);
  gesturePending=true;
  boolean sent=dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p,0,320)).build(),new GestureResultCallback(){
   @Override public void onCompleted(GestureDescription g){gesturePending=false;Local.log(FacebookService.this,"FB: balayage terminé");}
   @Override public void onCancelled(GestureDescription g){gesturePending=false;Local.log(FacebookService.this,"FB: balayage annulé");}
  },h);
  if(!sent){gesturePending=false;Local.log(this,"FB: balayage refusé");}
 }
 private void mediaDiagnostic(){
  try{
   MediaSessionManager manager=getSystemService(MediaSessionManager.class);
   List<MediaController> sessions=manager.getActiveSessions(new ComponentName(this,SessionAccess.class));
   for(MediaController c:sessions)if(FB.equals(c.getPackageName())){
    PlaybackState s=c.getPlaybackState();MediaMetadata m=c.getMetadata();
    if(s!=null&&m!=null){
     Local.log(this,"FB média: durée="+m.getLong(MediaMetadata.METADATA_KEY_DURATION)+" position="+s.getPosition()+" seek="+((s.getActions()&PlaybackState.ACTION_SEEK_TO)!=0)+" speed="+((s.getActions()&PlaybackState.ACTION_SET_PLAYBACK_SPEED)!=0));return;
    }
   }
   Local.log(this,"FB média: aucune session exploitable");
  }catch(SecurityException ex){Local.log(this,"FB média: accès aux sessions non accordé");}
 }
}
