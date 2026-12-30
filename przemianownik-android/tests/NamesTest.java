package pl.codemonkey.przemianownik;
import java.util.*;
public class NamesTest {
 static void check(String a,String b){if(!a.equals(b))throw new AssertionError(a+" != "+b);}
 public static void main(String[] args){
  check(Names.candidate("Żółć i Łąka",".jpg",Set.of(),true,true,true,0),"Zolc_i_Laka.jpg");
  check(Names.candidate("ABC",".jpg",Set.of("abc.jpg"),true,true,true,0),"ABC_2.jpg");
  check(Names.candidate("CON",".jpg",Set.of(),true,true,true,0),"_CON.jpg");
  check(Names.candidate("   ",".jpg",Set.of(),true,true,true,0),"");
  check(Names.candidate("a/b  c",".PNG",Set.of(),true,true,true,0),"a_b_c.PNG");
  check(Names.candidate("ŁÓDŹ",".jpg",Set.of(),true,true,true,1),"lodz.jpg");
  check(Names.split("a.b.JPG")[1],".JPG");
  System.out.println("OK: 7 testów nazw");
 }
}