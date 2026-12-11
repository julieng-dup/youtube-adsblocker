package net.julieng.adslab;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.graphics.Color;
import android.provider.Settings;
import android.widget.*;
import android.view.View;
import android.content.SharedPreferences;
import android.content.ClipData;
import android.content.ClipboardManager;
public final class MainActivity extends Activity {
 private LinearLayout body; private TextView journal;
 private int dp(int x){return Math.round(x*getResources().getDisplayMetrics().density);}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
  body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(20),dp(32),dp(20),dp(24));scroll.addView(body);setContentView(scroll);
  text("Ads Lab Android",26);text("POC 0.1.0 • application YouTube officielle • sans root",14);
  text("1. Autorisations",18);
  button("Ouvrir les réglages d’accessibilité",()->startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
  text("Active Ads Lab — YouTube. Le service observe uniquement les fenêtres YouTube.",14);
  button("Accès aux sessions média (facultatif)",()->startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
  text("Android accorde cet accès via les notifications. Le service ne lit ni ne stocke leur contenu. Nécessaire uniquement aux essais média.",14);
  text("2. Méthodes indépendantes",18);
  toggle("skip","Clic automatique sur Ignorer",false);
  toggle("probe","Diagnostic des commandes média",false);
  toggle("seek","Saut en fin — expérimental",false);
  toggle("speed","Accélération ×4 — expérimental",false);
  text("Attention : YouTube peut ignorer les commandes ou les appliquer à la vidéo principale. Les essais média sont désactivés par défaut. Ne pas activer saut et accélération simultanément pour le premier test.",14);
  text("3. Journal local",18);toggle("log","Journal des événements",true);
  button("Actualiser",this::refresh);
  button("Copier le journal",()->{getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Ads Lab",Local.prefs(this).getString("journal","")));Toast.makeText(this,"Journal copié",Toast.LENGTH_SHORT).show();});
  button("Effacer le journal",()->{Local.prefs(this).edit().remove("journal").apply();refresh();});
  journal=text("",12);journal.setTextIsSelectable(true);refresh();
 }
 private TextView text(String s,int size){TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(Color.rgb(25,34,48));v.setPadding(0,dp(9),0,dp(6));body.addView(v);return v;}
 private void button(String label,Runnable task){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setOnClickListener(v->task.run());body.addView(b);}
 private void toggle(String key,String label,boolean def){Switch s=new Switch(this);s.setText(label);s.setPadding(0,dp(9),0,dp(9));SharedPreferences p=Local.prefs(this);s.setChecked(p.getBoolean(key,def));s.setOnCheckedChangeListener((v,checked)->p.edit().putBoolean(key,checked).apply());body.addView(s);}
 private void refresh(){if(journal!=null)journal.setText(Local.prefs(this).getString("journal","Aucun événement."));}
 @Override protected void onResume(){super.onResume();refresh();}
}
