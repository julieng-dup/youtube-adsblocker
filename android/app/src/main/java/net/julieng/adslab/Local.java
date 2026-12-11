package net.julieng.adslab;
import android.content.Context;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
final class Local {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("lab",Context.MODE_PRIVATE);}
 static boolean on(Context c,String k){return prefs(c).getBoolean(k,false);}
 static synchronized void log(Context c,String message){
  SharedPreferences p=prefs(c);
  if(!p.getBoolean("log",true))return;
  String s=p.getString("journal","")+new SimpleDateFormat("HH:mm:ss.SSS",Locale.ROOT).format(new Date())+" "+message+"\n";
  if(s.length()>24000){s=s.substring(s.length()-24000);int cut=s.indexOf('\n');if(cut>=0)s=s.substring(cut+1);}
  p.edit().putString("journal",s).apply();
 }
}
