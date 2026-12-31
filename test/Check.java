package io.github.tixinghaokan_eng.gamepc;
class Check {
 public static void main(String[] args) {
  assert "https://stream.example.com/".equals(Server.parse(" Stream.example.com "));
  assert "https://192.0.2.9/".equals(Server.parse("https://192.0.2.9/"));
  for (String bad : new String[]{null,"", "http://a.test", "https://a.test/stream", "https://user@a.test","a.test:443","a.test?x","999.1.2.3","a.test#tag","example.com@site.test","a..b","a.b\\c"}) assert Server.parse(bad)==null;
  float[] op={60f,120f}, ltpo={59.97f,89.97f,119.98f};
  assert ScreenPolicy.onePlus13("PJZ110");
  assert !ScreenPolicy.onePlus13("other");
  assert ScreenPolicy.request("hz120")==120;
  assert ScreenPolicy.request("hz240")==-1;
  assert ScreenPolicy.request(null)==-1;
  assert ScreenPolicy.pick(120,true,false,true,true,op)==120;
  assert ScreenPolicy.pick(60,true,false,true,true,op)==60;
  assert ScreenPolicy.pick(0,true,false,true,true,op)==0;
  assert ScreenPolicy.pick(90,true,false,true,true,op)==120;
  assert ScreenPolicy.pick(90,true,false,true,true,ltpo)==89.97f;
  assert ScreenPolicy.pick(120,true,false,true,true,ltpo)==119.98f;
  assert ScreenPolicy.pick(120,false,false,true,true,op)==0;
  assert ScreenPolicy.pick(120,true,true,true,true,op)==0;
  assert ScreenPolicy.pick(120,true,false,true,true,new float[]{60f})==120;
  assert ScreenPolicy.pick(120,true,false,false,true,new float[]{60f})==0;
  assert ScreenPolicy.pick(120,true,false,true,false,new float[]{60f})==0;
  assert ScreenPolicy.thermalTarget(120,3,false)==60;
  assert ScreenPolicy.thermalTarget(120,2,true)==60;
  assert ScreenPolicy.thermalTarget(120,1,false)==120;
  assert ScreenPolicy.thermalTarget(120,4,true)==0;
  assert ScreenPolicy.thermalTarget(0,3,true)==0;
  assert ScreenPolicy.query("inspect:2376x1080@120")[0]==2376;
  assert ScreenPolicy.query("inspect:7680x4320@240")[2]==240;
  assert ScreenPolicy.query("inspect:7680x4320@241")==null;
  assert ScreenPolicy.query("inspect:0x0@120")==null;
  assert ScreenPolicy.query("inspect:1920x1080@60S")==null;
  assert PhoneAudio.isEnco("OPPO Enco X3");
  assert PhoneAudio.isEnco("EncoX3");
  assert !PhoneAudio.isEnco("Enco X30");
  assert !PhoneAudio.isEnco(null);
  assert "le".equals(PhoneAudio.classify(26));
  assert "classic".equals(PhoneAudio.classify(8));
  assert "call".equals(PhoneAudio.classify(7));
  assert "wired".equals(PhoneAudio.classify(22));
  assert "speaker".equals(PhoneAudio.classify(2));
  assert "other".equals(PhoneAudio.classify(-1));
  System.out.println("Display, power and output type checks passed");
 }
}
