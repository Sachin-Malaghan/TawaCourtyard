package com.brainrotinteractive.tawacourtyard;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import java.io.*;
public class Game extends Activity {
 private WebView web;
 private static final String BASE="https://appassets.androidplatform.net/";
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,insets)->{
   v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;
  });
  WebSettings settings=web.getSettings();
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setBlockNetworkLoads(true);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
    String url=request.getUrl().toString();
    if(url.startsWith(BASE)){
     String name=url.substring(BASE.length());
     if(name.matches("index[.]html|three[.]min[.]js|game[.]js"))
     try{return new WebResourceResponse(name.endsWith("js")?"application/javascript":"text/html","UTF-8",getAssets().open(name));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  setContentView(web);
  web.loadUrl(BASE+"index.html");
 }
 protected void onPause(){web.evaluateJavascript("if(typeof save==='function')save()",null);web.onPause();super.onPause();}
 protected void onResume(){super.onResume();web.onResume();web.evaluateJavascript("if(window.resumeGame)resumeGame()",null);}
 protected void onDestroy(){web.destroy();super.onDestroy();}
}
