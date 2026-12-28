import java.util.*;
import java.io.*;
import javax.microedition.rms.*;
final class Vfs {
    static final String HOME="/home/ubuntu";
    final Hashtable files=new Hashtable();
    String status="";int revision;
    Vfs(){
        dir("/");dir("/home");dir(HOME);dir(HOME+"/Desktop");dir(HOME+"/Documents");dir(HOME+"/Trash");dir("/etc");dir("/usr");dir("/bin");dir("/var");
        files.put("/etc/issue","Ubuntu 10.04.4 LTS \\n \\l");
        files.put(HOME+"/Documents/readme.txt","Welcome to Ubuntu 10.04 LTS!\nLucid Lynx\n");
        files.put(HOME+"/Desktop/Welcome.txt","Applications, Places, System.\nPress 1 for menu.");
        load();
    }
    void dir(String p){files.put(p,Boolean.TRUE);}
    boolean isDir(String p){return Boolean.TRUE.equals(files.get(p));}
    String read(String p){Object o=files.get(p);return o instanceof String?(String)o:null;}
    String resolve(String base,String raw){
        if(raw.length()==0||raw.equals("~"))return HOME;
        if(raw.startsWith("~/"))raw=HOME+raw.substring(1);
        if(!raw.startsWith("/"))raw=(base.equals("/")?"":base)+"/"+raw;
        Vector parts=new Vector();int i=0;
        while(i<raw.length()){int j=raw.indexOf('/',i);if(j<0)j=raw.length();String p=raw.substring(i,j);if(p.equals("..")){if(parts.size()>0)parts.removeElementAt(parts.size()-1);}else if(p.length()>0&&!p.equals("."))parts.addElement(p);i=j+1;}
        StringBuffer b=new StringBuffer();for(i=0;i<parts.size();i++)b.append('/').append((String)parts.elementAt(i));return b.length()==0?"/":b.toString();
    }
    Vector list(String path){
        Vector v=new Vector();String prefix=path.equals("/")?"/":path+"/";Enumeration en=files.keys();
        while(en.hasMoreElements()){String p=(String)en.nextElement();if(p.startsWith(prefix)&&p.length()>prefix.length()){String n=p.substring(prefix.length());if(n.indexOf('/')<0){int i=0;while(i<v.size()&&((String)v.elementAt(i)).compareTo(n)<0)i++;v.insertElementAt(n,i);}}}return v;
    }
    boolean save(String p,String content){
        if(!p.startsWith(HOME+"/")||p.length()>160||content.length()>2048||!isDir(resolve(p,".."))||isDir(p)||files.size()>=48&&!files.containsKey(p)){status="Cannot save here";return false;}
        Object old=files.get(p);files.put(p,content);if(!persist()){if(old==null)files.remove(p);else files.put(p,old);return false;}revision++;return true;
    }
    boolean persist(){
        RecordStore rs=null;
        try{ByteArrayOutputStream b=new ByteArrayOutputStream();DataOutputStream d=new DataOutputStream(b);int count=0;Enumeration e=files.keys();while(e.hasMoreElements()){String k=(String)e.nextElement();if(k.startsWith(HOME+"/")&&read(k)!=null)count++;}d.writeInt(count);e=files.keys();while(e.hasMoreElements()){String k=(String)e.nextElement(),s=read(k);if(k.startsWith(HOME+"/")&&s!=null){d.writeUTF(k);d.writeUTF(s);}}d.flush();byte[] raw=b.toByteArray();rs=RecordStore.openRecordStore("lucid.vfs",true);if(rs.getNumRecords()==0)rs.addRecord(raw,0,raw.length);else rs.setRecord(1,raw,0,raw.length);status="Saved";return true;}
        catch(Exception ex){status="RMS: "+ex.toString();return false;}finally{if(rs!=null)try{rs.closeRecordStore();}catch(Exception ex){status="RMS close error";}}
    }
    void load(){
        RecordStore rs=null;try{rs=RecordStore.openRecordStore("lucid.vfs",true);if(rs.getNumRecords()>0){DataInputStream d=new DataInputStream(new ByteArrayInputStream(rs.getRecord(1)));int n=d.readInt();if(n<0||n>48)throw new IOException("Invalid count");Hashtable loaded=new Hashtable();for(int i=0;i<n;i++){String p=d.readUTF(),s=d.readUTF();if(p.startsWith(HOME+"/")&&p.length()<=160&&s.length()<=2048&&!isDir(p))loaded.put(p,s);}Enumeration en=loaded.keys();while(en.hasMoreElements()){Object k=en.nextElement();files.put(k,loaded.get(k));}}}catch(Exception ex){status="RMS unavailable";}finally{if(rs!=null)try{rs.closeRecordStore();}catch(Exception ex){status="RMS close error";}}
    }
}
