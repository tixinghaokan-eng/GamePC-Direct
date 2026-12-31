package io.github.tixinghaokan_eng.gamepc;

import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.Spatializer;
import android.os.Build;
import org.json.JSONObject;

/** Media routing forecast, not an observation of WebView's private AudioTrack. */
final class PhoneAudio {
 private PhoneAudio(){}
 static String classify(int type){
  switch(type){
   case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:return "classic";
   case AudioDeviceInfo.TYPE_BLE_HEADSET:
   case AudioDeviceInfo.TYPE_BLE_SPEAKER:
   case AudioDeviceInfo.TYPE_BLE_BROADCAST:return "le";
   case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:return "call";
   case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:
   case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER_SAFE:return "speaker";
   case AudioDeviceInfo.TYPE_WIRED_HEADSET:
   case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
   case AudioDeviceInfo.TYPE_USB_HEADSET:
   case AudioDeviceInfo.TYPE_USB_DEVICE:
   case AudioDeviceInfo.TYPE_USB_ACCESSORY:return "wired";
   case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE:return "handset";
   default:return "other";
  }
 }
 static boolean isEnco(CharSequence product){
  if(product==null)return false;
  return product.toString().toLowerCase(java.util.Locale.ROOT).matches(".*\\benco[ _-]*x3\\b.*");
 }
 static String read(AudioManager am){
  String type="unknown";
  boolean enco=false, multiple=false;
  int spatial=-1;
  if(am!=null&&Build.VERSION.SDK_INT>=33){
   try{
    AudioAttributes attrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
     .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
    for(AudioDeviceInfo d:am.getAudioDevicesForAttributes(attrs)){
     if(d==null||!d.isSink())continue;
     String next=classify(d.getType());
     if(!"unknown".equals(type)&&!type.equals(next))multiple=true;
     type=next;
     if("le".equals(next)||"classic".equals(next)){
      try{enco|=isEnco(d.getProductName());}catch(RuntimeException ignored){}
     }
    }
   }catch(RuntimeException ignored){}
   try{
    Spatializer s=am.getSpatializer();
    spatial=!s.isAvailable()?0:!s.isEnabled()?1:2;
   }catch(RuntimeException ignored){}
  }
  // Never transmit the device address, user-supplied device name or paired-device list.
  if(multiple){type="multi";enco=false;}
  return "{\"route\":\""+type+"\",\"enco\":"+enco+",\"spatial\":"+spatial+"}";
 }
}
