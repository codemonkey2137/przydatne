package pl.codemonkey.przemianownik;
import java.text.Normalizer;
import java.nio.charset.StandardCharsets;
import java.util.*;
final class Names {
 static String[] split(String name) {
  int p=name.lastIndexOf('.');
  return p>0&&p<name.length()-1?new String[]{name.substring(0,p),name.substring(p)}:new String[]{name,""};
 }
 static String key(String s){return Normalizer.normalize(s,Normalizer.Form.NFC).toLowerCase(Locale.ROOT);}
 static String cut(String s,int max){StringBuilder b=new StringBuilder();int n=0;for(int i=0;i<s.length();){int cp=s.codePointAt(i);String c=new String(Character.toChars(cp));int k=c.getBytes(StandardCharsets.UTF_8).length;if(n+k>max)break;b.append(c);n+=k;i+=Character.charCount(cp);}return b.toString();}
 static String normalize(String s,boolean spaces,boolean polish,boolean collapse,int letterCase){
  s=s.trim();if(polish)s=Normalizer.normalize(s.replace('ł','l').replace('Ł','L'),Normalizer.Form.NFD).replaceAll("\\p{M}+","");
  if(spaces)s=s.replaceAll("(?U)\\s+","_");
  if(letterCase==1)s=s.toLowerCase(Locale.forLanguageTag("pl"));if(letterCase==2)s=s.toUpperCase(Locale.forLanguageTag("pl"));
  s=s.replaceAll("[<>:\"/\\\\|?*\\p{Cntrl}]","_").replaceAll("^[\\s.]+|[\\s.]+$","");
  if(collapse)s=s.replaceAll("_+","_");
  if(s.matches("(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\\..*)?$"))s="_"+s;
  return s;
 }
 static String candidate(String raw,String ext,Set<String> used,boolean spaces,boolean polish,boolean collapse,int letterCase){
  String base=normalize(raw,spaces,polish,collapse,letterCase);if(base.isEmpty())return "";
  int max=240-ext.getBytes(StandardCharsets.UTF_8).length;if(max<8)return "";
  base=cut(base,max);String n=base;int i=2;
  while(used.contains(key(n+ext))){String suffix="_"+i++;n=cut(base,max-suffix.length())+suffix;}
  return n+ext;
 }
}
