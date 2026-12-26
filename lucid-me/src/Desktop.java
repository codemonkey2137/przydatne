import javax.microedition.lcdui.*;
import java.util.*;
public final class Desktop extends Canvas implements Runnable {
    final Main main;final Vfs fs=new Vfs();final Boot boot=new Boot();final Cursor cursor=new Cursor();
    final Vector windows=new Vector();Window active,dragWindow;App dragApp;Thread worker;
    Image buffer,wall;Graphics bg;int sw,sh,panel,bar,space,wallpaper,menu=-1,submenu=-1,mx,my,heldKey,dragX,dragY;
    boolean typing,moved,showDesktop;long lastClick,now,started=System.currentTimeMillis(),clockTime;int lastX=-99,lastY=-99;String clock="00:00",notice="";long noticeUntil;
    final Calendar calendar=Calendar.getInstance();
    static final String[][] MENUS={{"Accessories >","Internet >","Games >","Office >","System Tools >"},{"Home Folder","Desktop","Documents","Computer","Trash"},{"About Ubuntu","Lock Screen","Shut Down"}};
    static final String[][] SUB={{"Terminal","Text Editor","Calculator","Clock"},{"Firefox"},{"Mines"},{"Text Editor"},{"Terminal","About Ubuntu"}};
    static final String[] ICONS={"Home","Trash","Computer"};
    static final String[] CONTEXT={"Open Terminal","New Text File","Change Background","Show Desktop"};
    Desktop(Main m){main=m;setFullScreenMode(true);}
    synchronized void resume(){if(worker!=null)return;worker=new Thread(this);worker.start();}
    synchronized void pause(){worker=null;cursor.stop();heldKey=0;dragWindow=null;dragApp=null;}
    protected synchronized void hideNotify(){cursor.stop();heldKey=0;dragWindow=null;dragApp=null;}
    public void run(){Thread self=Thread.currentThread();while(true){long t=System.currentTimeMillis();boolean off=false;synchronized(this){if(worker!=self)return;try{update(t);off=boot.phase==4&&t-boot.start>=1600;}catch(Exception e){message("Desktop: "+e.toString());}}if(off){main.powerOff();return;}repaint();serviceRepaints();try{Thread.sleep(Math.max(1,1000/Theme.FPS-(System.currentTimeMillis()-t)));}catch(InterruptedException e){return;}}}
    synchronized void message(String s){notice=s;noticeUntil=System.currentTimeMillis()+2300;}
    void layout(int w,int h){
        if(w<1||h<1)return;if(w==sw&&h==sh)return;
        int oldw=sw,oldh=sh;sw=w;sh=h;panel=Math.max(Theme.FONT.getHeight()+4,Theme.scale(20,w,h));bar=Math.max(Theme.FONT.getHeight()+3,Theme.scale(19,w,h));
        if(oldw>0){cursor.x=cursor.x*w/oldw;cursor.y=cursor.y*h/oldh;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);z.x=z.x*w/oldw;z.y=z.y*h/oldh;z.w=z.w*w/oldw;z.h=z.h*h/oldh;z.fit(w,h,panel);}}else{cursor.x=w/2;cursor.y=h/2;}
        buffer=null;wall=null;bg=null;
        try{buffer=Image.createImage(w,h);bg=buffer.getGraphics();}catch(OutOfMemoryError e){buffer=null;bg=null;}
        makeWall();
    }
    void makeWall(){wall=null;try{wall=Image.createImage(sw,sh);Theme.wallpaper(wall.getGraphics(),sw,sh,wallpaper);}catch(OutOfMemoryError e){wall=null;}}
    protected synchronized void sizeChanged(int w,int h){layout(w,h);}
    void update(long t){now=t;layout(getWidth(),getHeight());boot.tick(t);if(t-clockTime>=1000){clockTime=t;calendar.setTime(new Date(t));clock=two(calendar.get(Calendar.HOUR_OF_DAY))+":"+two(calendar.get(Calendar.MINUTE));}
        if(boot.phase!=3)return;
        moveCursor(t);
        for(int i=0;i<windows.size();i++)((Window)windows.elementAt(i)).app.tick(t);
    }
    void moveCursor(long t){if(cursor.tick(sw,sh,t)&&cursor.fire){moved=true;if(dragWindow!=null&&!dragWindow.maximized){dragWindow.x=cursor.x-dragX;dragWindow.y=cursor.y-dragY;dragWindow.fit(sw,sh,panel);}else if(dragApp!=null&&active!=null)dragApp.drag(cursor.x-active.x-1,cursor.y-active.y-bar,active.w-2,active.h-bar-1);}}
    static String two(int n){return n<10?"0"+n:""+n;}
    protected synchronized void paint(Graphics g){layout(getWidth(),getHeight());if(sw<=0||sh<=0)return;Graphics target=bg==null?g:bg;target.setClip(0,0,sw,sh);try{if(boot.phase==3)drawDesktop(target);else boot.draw(target,sw,sh,now==0?System.currentTimeMillis():now);}catch(Exception e){target.setColor(0x302020);target.fillRect(0,0,sw,sh);Theme.text(target,"Display error: "+e,2,2,0xffffff,sw-4);}if(buffer!=null)g.drawImage(buffer,0,0,Graphics.TOP|Graphics.LEFT);}
    int iconSize(){return Math.max(20,Theme.scale(32,sw,sh));}
    int iconStep(){return iconSize()+Theme.LH+8;}
    int menuW(){return Math.min(sw,Math.max(100,Theme.scale(158,sw,sh)));}
    int rowH(){return Math.max(Theme.LH+3,Theme.scale(22,sw,sh));}
    int tabW(){return Math.max(22,(sw-workStart())/4);}
    int workStart(){return Math.max(sw/2,sw-(Math.max(9,Theme.scale(15,sw,sh))*4+16));}
    int workspaceCell(){return Math.max(5,(sw-workStart()-14)/4);}
    int segment(){return Math.max(18,(sw-clockWidth())/3);}
    int clockWidth(){return Math.min(sw/2,Theme.FONT.stringWidth(clock)+8+(sw>=240?44:0));}
    void drawDesktop(Graphics g){
        if(wall!=null)g.drawImage(wall,0,0,Graphics.TOP|Graphics.LEFT);else Theme.wallpaper(g,sw,sh,wallpaper);
        int s=iconSize();for(int i=0;i<3;i++){int y=panel+5+i*iconStep();if(y+s+Theme.LH>sh-panel)break;Theme.icon(g,i,9,y,s);Theme.text(g,ICONS[i],5,y+s+1,0x241420,sw-6);Theme.text(g,ICONS[i],4,y+s,0xffffff,sw-5);}
        for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized)z.draw(g,z==active,bar,typing&&z==active);}
        Theme.grad(g,0,0,sw,panel,0x514744,0x272322);Theme.grad(g,0,sh-panel,sw,panel,0x4b4240,0x292523);
        int seg=segment(),y=(panel-Theme.FONT.getHeight())/2;
        if(menu>=0&&menu<3){g.setColor(Theme.PURPLE);g.fillRect(menu*seg,0,seg,panel);}
        Theme.text(g,sw<205?"Apps":"Applications",2,y,0xffffff,seg-3);Theme.text(g,"Places",seg+2,y,0xffffff,seg-3);Theme.text(g,sw<170?"Sys":"System",seg*2+2,y,0xffffff,seg-3);
        Theme.text(g,clock,sw-Theme.FONT.stringWidth(clock)-3,y,0xffffff,Theme.FONT.stringWidth(clock)+1);
        if(sw>=240){int bx=sw-clockWidth()+2;g.setColor(0xbfc6bf);for(int i=0;i<3;i++)g.fillRect(bx+i*3,panel-5-i*3,2,3+i*3);g.fillTriangle(bx+13,panel/2,bx+19,panel/2-4,bx+19,panel/2+4);g.drawArc(bx+17,panel/2-5,10,10,-70,140);Theme.text(g,"ubuntu",bx+29,y,0xffffff,Math.max(0,clockWidth()-29-Theme.FONT.stringWidth(clock)-4));}
        int count=visibleCount(),tw=Math.max(16,(workStart()-3)/Math.max(1,count)),j=0;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space!=space)continue;int x=2+j++*tw;Theme.grad(g,x,sh-panel+2,tw-2,panel-4,z==active&&!z.minimized?0x796160:0x554b49,z==active&&!z.minimized?0x5b393e:0x383130);Theme.text(g,z.app.title,x+2,sh-panel+y,0xffffff,tw-5);}
        int cell=workspaceCell(),wx=workStart();for(int i=0;i<4;i++){int x=wx+i*cell;g.setColor(i==space?0xa35d73:0x67575a);g.fillRect(x,sh-panel+3,cell-2,panel-6);g.setColor(0xaca19e);g.drawRect(x,sh-panel+3,cell-2,panel-7);}
        Theme.icon(g,1,sw-13,sh-panel+2,12);
        if(menu>=0)drawMenu(g);
        if(now<noticeUntil){g.setColor(0x342c2c);g.fillRect(2,sh-panel-Theme.LH-2,sw-4,Theme.LH+1);Theme.text(g,notice,4,sh-panel-Theme.LH-1,0xffffff,sw-8);}
        cursor.draw(g,Math.max(9,Theme.scale(15,sw,sh)));
    }
    int visibleCount(){int n=0;for(int i=0;i<windows.size();i++)if(((Window)windows.elementAt(i)).space==space)n++;return n;}
    String[] items(){if(menu==3)return CONTEXT;return submenu>=0?SUB[submenu]:MENUS[menu];}
    void drawMenu(Graphics g){String[] a=items();int w=menuW(),rh=rowH();g.setColor(0x352b2a);g.fillRect(mx+2,my+2,w,rh*a.length);g.setColor(Theme.PAPER);g.fillRect(mx,my,w,rh*a.length);for(int i=0;i<a.length;i++){int y=my+i*rh;boolean hi=cursor.x>=mx&&cursor.x<mx+w&&cursor.y>=y&&cursor.y<y+rh;if(hi)Theme.grad(g,mx,y,w,rh,0xd88b51,0xa04d6b);Theme.text(g,a[i],mx+5,y+(rh-Theme.FONT.getHeight())/2,hi?0xffffff:Theme.INK,w-10);}g.setColor(0x6b5b54);g.drawRect(mx,my,w-1,rh*a.length-1);}
    void openMenu(int m,int x,int y){menu=m;submenu=-1;mx=Theme.limit(x,0,sw-menuW());my=Theme.limit(y,panel,sh-panel-rowH()*items().length);}
    void selectMenu(int i){if(menu==0&&submenu<0){submenu=i;my=Theme.limit(my,panel,sh-panel-rowH()*items().length);return;}String item=items()[i];menu=-1;submenu=-1;launch(item);}
    void launch(String item){
        if(item.equals("Terminal")||item.equals("Open Terminal"))open(new TerminalApp(this));
        else if(item.equals("Text Editor")||item.equals("New Text File"))open(new EditorApp(this,Vfs.HOME+"/Documents/notes.txt"));
        else if(item.equals("Calculator"))open(new CalcApp(this));
        else if(item.equals("Clock"))open(new ClockApp(this));
        else if(item.equals("About Ubuntu"))open(new AboutApp(this));
        else if(item.equals("Firefox"))open(new BrowserApp(this));
        else if(item.equals("Mines"))open(new MineApp(this));
        else if(item.equals("Home Folder"))open(new FilesApp(this,Vfs.HOME));
        else if(item.equals("Computer"))open(new FilesApp(this,"/"));
        else if(item.equals("Desktop")||item.equals("Documents")||item.equals("Trash"))open(new FilesApp(this,Vfs.HOME+"/"+item));
        else if(item.equals("Lock Screen"))lock();
        else if(item.equals("Shut Down"))boot.shutdown(now);
        else if(item.equals("Change Background"))changeWall();
        else if(item.equals("Show Desktop"))minAll();
    }
    void open(App app){if(windows.size()>=10){message("Too many open windows");return;}int offset=(windows.size()%4)*Math.max(4,Theme.scale(8,sw,sh));int w=sw-Math.max(8,sw/12),h=sh-2*panel-Math.max(6,sh/10);Window z=new Window(app,(sw-w)/2+offset/2,panel+offset,w,h,space);z.fit(sw,sh,panel);windows.addElement(z);active=z;typing=false;menu=-1;showDesktop=false;}
    void focus(Window z){if(z==null)return;windows.removeElement(z);windows.addElement(z);active=z;z.minimized=false;typing=false;}
    void pick(){active=null;typing=false;for(int i=windows.size()-1;i>=0;i--){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized){active=z;break;}}}
    void close(){if(active!=null){active.app.close();windows.removeElement(active);pick();}}
    void minimize(){if(active!=null){active.minimized=true;pick();}}
    void minAll(){showDesktop=!showDesktop;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space)z.minimized=showDesktop;}pick();}
    void switchWindow(){int start=active==null?0:windows.indexOf(active);for(int j=1;j<=windows.size();j++){int i=(start-j+windows.size())%windows.size();Window z=(Window)windows.elementAt(i);if(z.space==space){focus(z);return;}}}
    void changeWall(){wallpaper=(wallpaper+1)%3;makeWall();}
    void lock(){typing=false;cursor.stop();menu=-1;boot.lock(now);}
    Window at(int x,int y){for(int i=windows.size()-1;i>=0;i--){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized&&z.hit(x,y))return z;}return null;}
    void down(){cursor.fire=true;moved=false;dragWindow=null;dragApp=null;Window z=at(cursor.x,cursor.y);if(menu<0&&z!=null){boolean wasTyping=typing&&z==active;if(z!=active)focus(z);else typing=wasTyping;if(cursor.y<z.y+bar&&z.control(cursor.x,bar)<0){dragWindow=z;dragX=cursor.x-z.x;dragY=cursor.y-z.y;}else if(cursor.y>=z.y+bar&&z.app instanceof EditorApp){dragApp=z.app;z.app.click(cursor.x-z.x-1,cursor.y-z.y-bar,z.w-2,z.h-bar-1,false);}}}
    void up(){if(!cursor.fire)return;cursor.fire=false;dragWindow=null;dragApp=null;if(!moved)click();moved=false;}
    void click(){
        int x=cursor.x,y=cursor.y;long t=System.currentTimeMillis();boolean twice=t-lastClick<Theme.DOUBLE_CLICK&&Math.abs(x-lastX)<=4&&Math.abs(y-lastY)<=4;lastClick=twice?0:t;lastX=x;lastY=y;
        if(menu>=0){String[] a=items();if(x>=mx&&x<mx+menuW()&&y>=my&&y<my+a.length*rowH()){selectMenu((y-my)/rowH());return;}menu=-1;return;}
        if(y<panel){int seg=segment();if(x<seg*3)openMenu(x/seg,(x/seg)*seg,panel);else launch("Clock");return;}
        if(y>=sh-panel){if(x>=sw-14){launch("Trash");return;}if(x>=workStart()){space=Theme.limit((x-workStart())/workspaceCell(),0,3);showDesktop=false;pick();return;}int n=0,tw=Math.max(16,(workStart()-3)/Math.max(1,visibleCount()));int wanted=Math.max(0,(x-2)/tw);for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space&&n++==wanted){if(active==z&&!z.minimized)minimize();else focus(z);return;}}return;}
        Window z=at(x,y);if(z!=null){if(active!=z)focus(z);if(y<z.y+bar){int c=z.control(x,bar);if(c==0)close();else if(c==1)minimize();else if(c==2||twice)z.maximize(sw,sh,panel);return;}z.app.click(x-z.x-1,y-z.y-bar,z.w-2,z.h-bar-1,twice);if(z==active&&z.app.wantsInput()){typing=true;cursor.direction(0,0,t);}return;}
        typing=false;if(x<iconSize()+20&&y>=panel+5){int i=(y-panel-5)/iconStep();if(i>=0&&i<3&&twice)launch(i==0?"Home Folder":i==1?"Trash":"Computer");}
    }
    int action(int k){if(k==-1)return UP;if(k==-2)return DOWN;if(k==-3)return LEFT;if(k==-4)return RIGHT;if(k==-5||k==10||k==13)return FIRE;try{return getGameAction(k);}catch(IllegalArgumentException ex){return 0;}}
    int motion(int k,int a){if(k==KEY_NUM2)return UP;if(k==KEY_NUM8)return DOWN;if(k==KEY_NUM4)return LEFT;if(k==KEY_NUM6)return RIGHT;if(k>=KEY_NUM0&&k<=KEY_NUM9)return 0;return a;}
    boolean fire(int k,int a){return k==KEY_NUM5||k<0&&a==FIRE||k==10||k==13;}
    protected synchronized void keyPressed(int k){
        long t=System.currentTimeMillis();int a=action(k);
        if(boot.phase==0){if(fire(k,a))boot.phase=1;return;}
        if(boot.phase==1){if(k==KEY_POUND||k<0&&a==FIRE||k==10||k==13||k==-7){boot.login(t);return;}if(k>=KEY_NUM0&&k<=KEY_NUM9)boot.password.digit(k-KEY_NUM0,t);else if(k==-6||k==-8||k==8||k==127)boot.password.back();else if(k==KEY_STAR)boot.password.put(' ');return;}
        if(boot.phase!=3)return;
        if(typing&&active!=null){if(k==-7){typing=false;active.app.input(-7,0,t);return;}active.app.input(k,a,t);return;}
        if(k==-6){if(menu==3)menu=-1;else openMenu(3,cursor.x,cursor.y);return;}if(k==-7){switchWindow();return;}
        if(k==KEY_NUM1){if(menu==0)menu=-1;else{openMenu(0,0,panel);cursor.x=mx+5;cursor.y=my+rowH()/2;}return;}
        if(k==KEY_NUM3){launch("Clock");return;}if(k==KEY_NUM7){minAll();return;}if(k==KEY_NUM9){close();return;}if(k==KEY_STAR){changeWall();return;}if(k==KEY_POUND){lock();return;}
        if(fire(k,a)){if(!cursor.fire)down();return;}
        int d=motion(k,a);if(d==UP||d==DOWN||d==LEFT||d==RIGHT){heldKey=k;cursor.direction(d==LEFT?-1:d==RIGHT?1:0,d==UP?-1:d==DOWN?1:0,t);moveCursor(t);}
    }
    protected synchronized void keyReleased(int k){if(k==heldKey){heldKey=0;cursor.direction(0,0,System.currentTimeMillis());}if(boot.phase==3&&cursor.fire&&fire(k,action(k)))up();}
    protected synchronized void keyRepeated(int k){if(typing&&(k==-8||k==-6||k==8||k==127)&&active!=null)active.app.input(k,action(k),System.currentTimeMillis());}
}
