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
 static boolean space(int c){return Character.isWhitespace(c)||Character.isSpaceChar(c)||c==0x85;}
 static String trimEdges(String s,boolean dots){int a=0,b=s.length();while(a<b){int c=s.codePointAt(a);if(!space(c)&&(!dots||c!='.'))break;a+=Character.charCount(c);}while(b>a){int c=s.codePointBefore(b);if(!space(c)&&(!dots||c!='.'))break;b-=Character.charCount(c);}return s.substring(a,b);}
 static String normalize(String s,boolean spaces,boolean polish,boolean collapse,int letterCase){
  s=trimEdges(s,false);
  if(polish)s=Normalizer.normalize(s.replace('ł','l').replace('Ł','L'),Normalizer.Form.NFD);
  if(letterCase==1)s=s.toLowerCase(Locale.forLanguageTag("pl"));if(letterCase==2)s=s.toUpperCase(Locale.forLanguageTag("pl"));
  StringBuilder out=new StringBuilder();boolean previousSpace=false;
  for(int i=0;i<s.length();){int c=s.codePointAt(i);i+=Character.charCount(c);int type=Character.getType(c);
   if(polish&&(type==Character.NON_SPACING_MARK||type==Character.COMBINING_SPACING_MARK||type==Character.ENCLOSING_MARK))continue;
   if(spaces&&space(c)){if(previousSpace)continue;previousSpace=true;c='_';}else previousSpace=false;
   if(Character.isISOControl(c)||"<>:\"/\\|?*".indexOf(c)>=0)c='_';
   if(collapse&&c=='_'&&out.length()>0&&out.charAt(out.length()-1)=='_')continue;
   out.appendCodePoint(c);
  }
  s=trimEdges(out.toString(),true);
  String low=s.toLowerCase(Locale.ROOT);int dot=low.indexOf('.');String head=dot<0?low:low.substring(0,dot);
  if(head.equals("con")||head.equals("prn")||head.equals("aux")||head.equals("nul")||(head.length()==4&&(head.startsWith("com")||head.startsWith("lpt"))&&head.charAt(3)>='1'&&head.charAt(3)<='9'))s="_"+s;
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
