import javax.microedition.lcdui.*;
import java.util.Vector;
final class FilesApp extends App {
    String path;Vector list;int selected=-1,offset;int seen;
    FilesApp(Desktop d,String p){super(d,"Nautilus");path=p;refresh();}
    void refresh(){list=desktop.fs.list(path);selected=-1;offset=0;seen=desktop.fs.revision;}
    void tick(long now){if(seen!=desktop.fs.revision)refresh();}
    int tile(int w){return Math.max(43,Math.min(75,w/Math.max(1,w/62)));}
    int header(){return Theme.LH*2+3;}
    int cols(int w){return Math.max(1,w/tile(w));}
    int row(){return desktop.sw<=176?30+Theme.LH:42+Theme.LH;}
    int imageSize(){return desktop.sw<=176?22:28;}
    void draw(Graphics g,int w,int h,boolean focus){
        g.setColor(0xf6f5f0);g.fillRect(0,0,w,h);Theme.grad(g,0,0,w,Theme.LH+3,0xe8e5df,0xcfcac2);Theme.text(g,"< Up   Home",3,1,Theme.INK,w-6);Theme.text(g,path,3,Theme.LH+3,Theme.INK,w-6);
        int c=cols(w),t=tile(w),r=row();for(int i=offset;i<list.size();i++){int n=i-offset,x=n%c*t,y=header()+n/c*r;if(y>=h-Theme.LH)break;String name=(String)list.elementAt(i);String full=desktop.fs.resolve(path,name);if(i==selected){g.setColor(0xdac0c9);g.fillRect(x+1,y,t-2,r-2);}Theme.icon(g,desktop.fs.isDir(full)?3:4,x+(t-imageSize())/2,y+2,imageSize());Theme.text(g,name,x+3,y+imageSize()+4,Theme.INK,t-6);}
        g.setColor(0xdad7d0);g.fillRect(0,h-Theme.LH,w,Theme.LH);Theme.text(g,"Items: "+list.size()+"  < > scroll",2,h-Theme.LH,Theme.INK,w-4);
    }
    void click(int x,int y,int w,int h,boolean twice){if(y<Theme.LH+3){path=x<w/3?desktop.fs.resolve(path,".."):Vfs.HOME;refresh();return;}if(y>=h-Theme.LH){int c=cols(w),last=Math.max(0,(list.size()-1)/c*c);offset=Theme.limit(offset+(x<w/2?-c:c),0,last);return;}if(y<header())return;int i=offset+(y-header())/row()*cols(w)+Math.min(cols(w)-1,x/tile(w));if(i<0||i>=list.size())return;if((twice||desktop.prefs.singleClick)&&selected==i||desktop.prefs.singleClick){String p=desktop.fs.resolve(path,(String)list.elementAt(i));if(desktop.fs.isDir(p)){path=p;refresh();}else desktop.open(new EditorApp(desktop,p));}else selected=i;}
}
