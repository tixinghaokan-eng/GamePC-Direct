package io.github.tixinghaokan_eng.gamepc;
/** A preference for this activity only. Never change display mode or system settings. */
final class ScreenPolicy {
 static int[] query(String data){
  if(data==null||!data.matches("inspect:[0-9]{2,4}x[0-9]{2,4}@[0-9]{1,3}"))return null;
  String[] v=data.substring(8).split("[x@]");
  int w=Integer.parseInt(v[0]),h=Integer.parseInt(v[1]),fps=Integer.parseInt(v[2]);
  if(w<64||w>7680||h<64||h>4320||fps<1||fps>240)return null;
  return new int[]{w,h,fps};
 }
 static int thermalTarget(int target,int level,boolean warm){
  if(level>=4)return 0;
  return warm||level>=3?Math.min(60,target):target;
 }
 static boolean onePlus13(String model){
  return "PJZ110".equalsIgnoreCase(model)||"OnePlus 13".equalsIgnoreCase(model);
 }
 static int request(String m){
  if("hz60".equals(m))return 60;
  if("hz90".equals(m))return 90;
  if("hz120".equals(m))return 120;
  return "hz0".equals(m)?0:-1;
 }
 static float pick(int target, boolean active, boolean saver, boolean modern, boolean op13, float[] rates){
  if(!active||saver||(target!=60&&target!=90&&target!=120))return 0;
  float next=0;
  for(float f:rates){
   if(Math.abs(f-target)<1.0f)return f;
   if(f>target&&f<121&&(next==0||f<next))next=f;
  }
  // Some firmware only lists the currently permitted mode. The OS decides.
  if(target==90&&next>0)return next;
  if(modern&&op13)return target==90?120:target;
  return 0;
 }
}
