package com.brainrotinteractive.tawacourtyard;
import android.app.Activity;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.*;
import android.view.*;
import android.widget.FrameLayout;
import java.io.*;
public class Game extends Activity {
 private WebView web;
 private static final String BASE="https://appassets.androidplatform.net/";
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  // A WebView ignores its own padding when it lays out a page. Pad a container
  // instead, so the status and navigation bars never cover the controls.
  FrameLayout frame=new FrameLayout(this);
  frame.setBackgroundColor(0xFF083746);
  frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
  frame.setOnApplyWindowInsetsListener((v,insets)->{
   v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets.consumeSystemWindowInsets();
  });
  WebSettings settings=web.getSettings();
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setBlockNetworkLoads(true);
  // Only the bundled page can load, so nothing else ever reaches this object.
  web.addJavascriptInterface(new Share(),"TawaShare");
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
  setContentView(frame);
  web.loadUrl(BASE+"index.html");
 }
 protected void onPause(){web.evaluateJavascript("if(typeof save==='function')save()",null);web.onPause();super.onPause();}
 protected void onResume(){super.onResume();web.onResume();web.evaluateJavascript("if(window.resumeGame)resumeGame()",null);}
 protected void onDestroy(){web.destroy();super.onDestroy();}
 // Runs only after the player taps Share picture. Android's own menu then asks
 // where to send it. The one picture stays in the private cache, no permission needed.
 private final class Share {
  @JavascriptInterface public boolean picture(String jpeg,String words){
   try{
    byte[] data=Base64.decode(jpeg,Base64.DEFAULT);
    try(OutputStream out=new FileOutputStream(Pictures.file(Game.this))){out.write(data);}
    Uri uri=Uri.parse("content://"+getPackageName()+".pictures/"+Pictures.NAME);
    Intent send=new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM,uri).putExtra(Intent.EXTRA_TEXT,words);
    send.setClipData(ClipData.newRawUri(null,uri));
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    runOnUiThread(()->startActivity(Intent.createChooser(send,null)));
    return true;
   }catch(IOException|IllegalArgumentException e){return false;}
  }
 }
 // Lends that single picture, read only, to the app the player picks.
 public static class Pictures extends ContentProvider {
  static final String NAME="tawa-courtyard.jpg";
  static File file(Context c){return new File(c.getCacheDir(),NAME);}
  private void check(Uri uri) throws FileNotFoundException{if(!("/"+NAME).equals(uri.getPath()))throw new FileNotFoundException();}
  public boolean onCreate(){return true;}
  public String getType(Uri uri){return "image/jpeg";}
  public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
   check(uri);
   if(!"r".equals(mode))throw new FileNotFoundException();
   return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
  }
  public Cursor query(Uri uri,String[] columns,String where,String[] args,String order){
   if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
   MatrixCursor rows=new MatrixCursor(columns,1);
   MatrixCursor.RowBuilder row=rows.newRow();
   for(String name:columns)row.add(OpenableColumns.DISPLAY_NAME.equals(name)?NAME:OpenableColumns.SIZE.equals(name)?(Object)file(getContext()).length():null);
   return rows;
  }
  public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
  public int delete(Uri uri,String where,String[] args){throw new UnsupportedOperationException();}
  public int update(Uri uri,ContentValues values,String where,String[] args){throw new UnsupportedOperationException();}
 }
}
