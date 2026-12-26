import javax.microedition.lcdui.*;
import java.util.*;
final class TerminalApp extends App {
    final TextInput input=new TextInput();final Vector lines=new Vector();final Vector wrapped=new Vector();int wrapWidth=-1;
    String path=Vfs.HOME,pending="",job="",prompt="ubuntu@ubuntu:~$ ";int scroll,progress;long next;boolean top,sudo;
    static final String[] APT={"Reading package lists...","Building dependency tree...","Connecting to archive.ubuntu.com","Get:1 lucid/main Packages","Fetched package indexes","Reading state information...","Unpacking packages...","Setting up packages...","Processing triggers...","Done."};
    TerminalApp(Desktop d){super(d,"Terminal");add("Ubuntu 10.04.4 LTS");add("Type help for commands.");}
    void add(String s){wrapWidth=-1;int p=0;do{int e=s.indexOf('\n',p);if(e<0)e=s.length();lines.addElement(s.substring(p,e));while(lines.size()>100)lines.removeElementAt(0);p=e+1;}while(p<=s.length());scroll=0;}
    void wrap(int width){if(wrapWidth==width)return;wrapWidth=width;wrapped.removeAllElements();for(int i=0;i<lines.size();i++){String s=(String)lines.elementAt(i);if(s.length()==0){wrapped.addElement(s);continue;}int p=0;while(p<s.length()){int n=1;while(p+n<s.length()&&Theme.FONT.substringWidth(s,p,n+1)<=width)n++;wrapped.addElement(s.substring(p,p+n));p+=n;}}}
    void updatePrompt(){String p=path.startsWith(Vfs.HOME)?"~"+path.substring(Vfs.HOME.length()):path;prompt="ubuntu@ubuntu:"+p+"$ ";}
    boolean wantsInput(){return true;}
    void tick(long t){input.tick(t);if(job.length()>0&&t>=next){next=t+380;add(APT[progress]);progress++;if(progress==APT.length){add(job+" complete.");job="";}}}
    void draw(Graphics g,int w,int h,boolean focus){
        g.setColor(0x170e18);g.fillRect(0,0,w,h);wrap(w-4);int lh=Theme.LH,rows=Math.max(1,h/lh-2),start=Math.max(0,wrapped.size()-rows-scroll);
        if(top){Theme.text(g,"top - "+desktop.clock,2,0,0xc0e8a4,w-4);Theme.text(g,"Tasks: 83, 1 running",2,lh,0xffffff,w-4);int p=(int)(desktop.now/450%33);Theme.text(g,"CPU: "+p+"% MEM: 128MB",2,lh*2,0xffffff,w-4);Theme.text(g,"PID USER  %CPU COMMAND",2,lh*3,0xffffff,w-4);Theme.text(g,"132 ubuntu "+p+" Xorg",2,lh*4,0xa2e38c,w-4);Theme.text(g,"245 ubuntu  2 gnome",2,lh*5,0xffffff,w-4);Theme.text(g,"# or 7: quit top",2,h-lh,0xf2cc87,w-4);return;}
        for(int i=0;i<rows&&start+i<wrapped.size();i++)Theme.text(g,(String)wrapped.elementAt(start+i),2,i*lh,0xe4ddd9,w-4);
        String p=sudo?"[sudo] password: ":prompt;int y=Math.max(0,h-lh*2);
        Theme.text(g,p,2,y,0x9cdb7e,w-4);
        int py=y+lh;String s=input.value();if(sudo){StringBuffer b=new StringBuffer();for(int i=0;i<s.length();i++)b.append('*');s=b.toString();}
        int from=0;while(from<input.caret&&Theme.FONT.substringWidth(s,from,input.caret-from)>w-9)from++;
        if(s.length()>=from)Theme.text(g,s.substring(from),2,py,0xffffff,w-4);
        if(focus&&(desktop.now/450%2==0)){int x=2+Theme.FONT.substringWidth(s,from,input.caret-from);g.setColor(0xa9d88b);g.drawLine(x,py,x,py+lh-2);}
        if(job.length()>0){g.setColor(Theme.ORANGE);g.fillRect(0,h-2,w*progress/APT.length,2);}
    }
    void input(int k,int a,long now){
        if(top){if(k==Canvas.KEY_POUND||k==Canvas.KEY_NUM7||k==-5)top=false;return;}
        if(k==Canvas.KEY_POUND||k==-5||k==10||k==13){String s=input.value();input.set("");if(sudo){sudo=false;String cmd=pending;pending="";exec(cmd,true);}else{add(prompt+s);exec(s,false);}return;}
        if(k>=Canvas.KEY_NUM0&&k<=Canvas.KEY_NUM9){input.digit(k-Canvas.KEY_NUM0,now);return;}
        if(k==-6||k==-8||k==8||k==127)input.back();else if(k==Canvas.KEY_STAR){input.commit();input.put(' ');}else if(a==Canvas.LEFT)input.select(input.caret-1,false);else if(a==Canvas.RIGHT)input.select(input.caret+1,false);else if(a==Canvas.UP)scroll=Math.min(Math.max(0,wrapped.size()-1),scroll+1);else if(a==Canvas.DOWN)scroll=Math.max(0,scroll-1);
    }
    void exec(String raw,boolean root){
        raw=raw.trim();if(raw.length()==0)return;int n=raw.indexOf(' ');String c=n<0?raw:raw.substring(0,n),arg=n<0?"":raw.substring(n+1).trim();
        if(c.equals("help"))add("ls cd pwd cat echo clear date whoami uname lsb_release df free uptime ps top apt-get sudo neofetch help exit");
        else if(c.equals("ls")){String p=arg.length()==0?path:desktop.fs.resolve(path,arg);if(!desktop.fs.isDir(p)){add("ls: not a directory");return;}Vector v=desktop.fs.list(p);for(int i=0;i<v.size();i++)add((String)v.elementAt(i));}
        else if(c.equals("cd")){String p=desktop.fs.resolve(path,arg);if(desktop.fs.isDir(p)){path=p;updatePrompt();}else add("cd: No such directory");}
        else if(c.equals("pwd"))add(path);
        else if(c.equals("cat")){String s=desktop.fs.read(desktop.fs.resolve(path,arg));add(s==null?"cat: No such file":s);}
        else if(c.equals("echo")){int q=arg.indexOf('>');if(q>=0){String p=desktop.fs.resolve(path,arg.substring(q+1).trim());add(desktop.fs.save(p,arg.substring(0,q).trim()+"\n")?"":desktop.fs.status);}else add(arg);}
        else if(c.equals("clear")){lines.removeAllElements();wrapWidth=-1;scroll=0;}
        else if(c.equals("date"))add(new Date().toString());
        else if(c.equals("whoami"))add(root?"root":"ubuntu");
        else if(c.equals("uname"))add(arg.equals("-a")?"Linux ubuntu 2.6.32-74-generic #142-Ubuntu i686 GNU/Linux":"Linux");
        else if(c.equals("lsb_release"))add("Distributor ID: Ubuntu\nDescription: Ubuntu 10.04.4 LTS\nRelease: 10.04\nCodename: lucid");
        else if(c.equals("df"))add("Filesystem  Size Used Avail\n/dev/sda1  8G  2G  6G\ntmpfs  128M  0  128M");
        else if(c.equals("free"))add("       total used free\nMem:    256  128  128\nSwap:   512    0  512");
        else if(c.equals("uptime"))add("up "+((desktop.now-desktop.started)/60000)+" min, 1 user");
        else if(c.equals("ps"))add("PID TTY CMD\n1 ? init\n132 tty7 Xorg\n245 ? gnome-panel\n414 pts/0 bash");
        else if(c.equals("top"))top=true;
        else if(c.equals("sudo")){if(arg.length()==0){add("usage: sudo command");return;}if(root){exec(arg,true);return;}pending=arg;sudo=true;}
        else if(c.equals("apt-get")){if(job.length()>0){add("apt is busy");return;}if(!root){add("E: Permission denied. Use sudo.");return;}if(arg.equals("update")||arg.startsWith("install ")&&arg.length()>8){job=arg;progress=0;next=desktop.now;}else add("Usage: apt-get update | install NAME");}
        else if(c.equals("neofetch"))add("      .--.    ubuntu@ubuntu\n   .-(    )-. Ubuntu 10.04.4 LTS\n   (___.__)   GNOME 2.30\n   Kernel: 2.6.32\n   Theme: Ambiance\n   Memory: 128 / 256 MiB");
        else if(c.equals("exit"))desktop.close();else add(c+": command not found");
    }
}
