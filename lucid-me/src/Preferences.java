import javax.microedition.rms.*;
final class Preferences {
    int wallpaper=0,speed=8;boolean singleClick=false;
    Preferences(){RecordStore r=null;try{r=RecordStore.openRecordStore("lucid.settings",true);if(r.getNumRecords()>0){byte[] b=r.getRecord(1);if(b.length==3){wallpaper=Theme.limit(b[0],0,3);speed=Theme.limit(b[1],1,8);singleClick=b[2]==1;}}}catch(Exception e){wallpaper=0;speed=8;}finally{if(r!=null)try{r.closeRecordStore();}catch(Exception e){}}}
    boolean save(){RecordStore r=null;try{r=RecordStore.openRecordStore("lucid.settings",true);byte[] b={(byte)wallpaper,(byte)speed,(byte)(singleClick?1:0)};if(r.getNumRecords()==0)r.addRecord(b,0,b.length);else r.setRecord(1,b,0,b.length);return true;}catch(Exception e){return false;}finally{if(r!=null)try{r.closeRecordStore();}catch(Exception e){}}}
}
