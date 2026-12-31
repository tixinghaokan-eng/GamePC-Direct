package io.github.tixinghaokan_eng.gamepc;
import android.os.Build;
import android.os.PowerManager;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Read only. No codec is allocated for the probe. */
final class PhoneStats {
 private PhoneStats(){}
 static int thermal(PowerManager power){
  if(Build.VERSION.SDK_INT>=29&&power!=null){
   try{return power.getCurrentThermalStatus();}catch(RuntimeException e){}
  }
  return -1;
 }
 static String inspect(int w,int h,int fps){
  JSONObject out=new JSONObject();
  JSONArray codecs=new JSONArray();
  try{
   out.put("size",w+"x"+h+"@"+fps);
   out.put("codecs",codecs);
   if(Build.VERSION.SDK_INT<29)return out.toString();
   MediaCodecInfo[] list=new MediaCodecList(MediaCodecList.REGULAR_CODECS).getCodecInfos();
   for(MediaCodecInfo info:list){
    if(codecs.length()>=32)break;
    try{
     // WebView can return the system alias instead of the canonical name.
     // Look up both, but show only the canonical name in capability rows.
     if(info.isEncoder())continue;
     String name=info.getName();
     if(!name.matches("[A-Za-z0-9_.-]{1,100}")||name.endsWith(".secure"))continue;
     for(String mime:info.getSupportedTypes()){
      String c="video/avc".equalsIgnoreCase(mime)?"h264":"video/hevc".equalsIgnoreCase(mime)?"h265":"video/av01".equalsIgnoreCase(mime)?"av1":null;
      if(c==null)continue;
      MediaCodecInfo.CodecCapabilities cap=info.getCapabilitiesForType(mime);
      if(cap.isFeatureRequired(MediaCodecInfo.CodecCapabilities.FEATURE_SecurePlayback))continue;
      JSONObject entry=new JSONObject();
      entry.put("name",name);
      entry.put("alias",info.isAlias());
      entry.put("codec",c);
      entry.put("hw",info.isHardwareAccelerated());
      entry.put("sw",info.isSoftwareOnly());
      entry.put("low",Build.VERSION.SDK_INT>=30&&cap.isFeatureSupported(MediaCodecInfo.CodecCapabilities.FEATURE_LowLatency));
      try{entry.put("fits",cap.getVideoCapabilities().areSizeAndRateSupported(w,h,fps));}catch(RuntimeException ignored){}
      codecs.put(entry);
     }
    }catch(RuntimeException e){}
   }
   out.put("read",true);
  }catch(Exception e){}
  return out.toString();
 }
}
