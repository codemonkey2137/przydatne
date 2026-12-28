import javax.microedition.lcdui.*;
import java.util.*;
public final class Desktop extends Canvas implements Runnable {
    final Main main;final Vfs fs=new Vfs();final Boot boot=new Boot();final Cursor cursor=new Cursor();
    final Vector windows=new Vector();Window active,dragWindow;App dragApp;Thread worker;
    Image buffer,wall;Graphics bg;int sw,sh,panel,bar,space,wallpaper,menu=-1,submenu=-1,mx,my,heldKey,dragX,dragY;
    boolean typing,moved,showDesktop; final boolean[] desktopShown=new boolean[4]; final Preferences prefs=new Preferences(); int menuIndex,menuOffset,selectedIcon=-1; long fireAt; boolean pointerDown; Window resizeWindow; int resizeW,resizeH;long lastClick,now,started=System.currentTimeMillis(),clockTime;int lastX=-99,lastY=-99;String clock="00:00",notice="";long noticeUntil;
    final Calendar calendar=Calendar.getInstance();
    static final String[][] MENUS={{"Accessories >","Internet >","Games >","Office >","System Tools >"},{"Home Folder","Desktop","Documents","Computer","Trash"},{"Preferences","About Ubuntu","Keyboard Help","Diagnostics","Lock Screen","Shut Down"}};
    static final String[][] SUB={{"Terminal","Text Editor","Calculator","Clock"},{"Firefox"},{"Mines"},{"Text Editor"},{"Terminal","About Ubuntu","Diagnostics"}};
    static final String[] ICONS={"Home","Trash","Computer"};
    static final String[] CONTEXT={"Open Terminal","New Text File","Change Background","Show Desktop"};
    Desktop(Main m){main=m;wallpaper=prefs.wallpaper;cursor.maxSpeed=prefs.speed;setFullScreenMode(true);}
    synchronized void resume(){if(worker!=null)return;worker=new Thread(this);worker.start();}
    synchronized void pause(){worker=null;cursor.stop();heldKey=0;dragWindow=null;dragApp=null;resizeWindow=null;pointerDown=false;}
    protected synchronized void hideNotify(){cursor.stop();heldKey=0;dragWindow=null;dragApp=null;resizeWindow=null;pointerDown=false;}
    public void run(){Thread self=Thread.currentThread();while(true){long t=System.currentTimeMillis();boolean off=false;synchronized(this){if(worker!=self)return;try{update(t);off=boot.phase==4&&t-boot.start>=1600;}catch(Exception e){message("Desktop: "+e.toString());}}if(off){main.powerOff();return;}repaint();serviceRepaints();try{Thread.sleep(Math.max(1,1000/Theme.FPS-(System.currentTimeMillis()-t)));}catch(InterruptedException e){return;}}}
    synchronized void message(String s){notice=s;noticeUntil=System.currentTimeMillis()+2300;}
    void layout(int w,int h){
        if(w<1||h<1)return;if(w==sw&&h==sh)return;
        int oldw=sw,oldh=sh;sw=w;sh=h;panel=Math.max(Theme.FONT.getHeight()+4,Theme.scale(20,w,h));bar=Math.max(Theme.FONT.getHeight()+3,Theme.scale(19,w,h));
        if(oldw>0){cursor.x=cursor.x*w/oldw;cursor.y=cursor.y*h/oldh;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);z.x=z.x*w/oldw;z.y=z.y*h/oldh;z.w=z.w*w/oldw;z.h=z.h*h/oldh;z.rx=z.rx*w/oldw;z.ry=z.ry*h/oldh;z.rw=z.rw*w/oldw;z.rh=z.rh*h/oldh;z.fit(w,h,panel);}}else{cursor.x=w/2;cursor.y=h/2;}
        buffer=null;wall=null;bg=null;
        try{buffer=Image.createImage(w,h);bg=buffer.getGraphics();}catch(OutOfMemoryError e){buffer=null;bg=null;}
        makeWall();if(menu>=0)positionMenu();
    }
    void makeWall(){wall=null;try{wall=Image.createImage(sw,sh);Theme.wallpaper(wall.getGraphics(),sw,sh,wallpaper);}catch(OutOfMemoryError e){wall=null;}}
    protected synchronized void sizeChanged(int w,int h){layout(w,h);}
    void update(long t){now=t;layout(getWidth(),getHeight());boot.tick(t);if(t-clockTime>=1000){clockTime=t;calendar.setTime(new Date(t));clock=two(calendar.get(Calendar.HOUR_OF_DAY))+":"+two(calendar.get(Calendar.MINUTE));}
        if(boot.phase!=3)return;
        moveCursor(t);
        for(int i=0;i<windows.size();i++)((Window)windows.elementAt(i)).app.tick(t);
    }
    void moveCursor(long t){if(cursor.tick(sw,sh,t)&&cursor.fire){moved=true;if(resizeWindow!=null&&!resizeWindow.maximized){resizeWindow.w=resizeW+cursor.x-dragX;resizeWindow.h=resizeH+cursor.y-dragY;resizeWindow.fit(sw,sh,panel);}else if(dragWindow!=null&&!dragWindow.maximized){dragWindow.x=cursor.x-dragX;dragWindow.y=cursor.y-dragY;dragWindow.fit(sw,sh,panel);}else if(dragApp!=null&&active!=null)dragApp.drag(cursor.x-active.x-1,cursor.y-active.y-bar,active.w-2,active.h-bar-1);}}
    static String two(int n){return n<10?"0"+n:""+n;}
    protected synchronized void paint(Graphics g){layout(getWidth(),getHeight());if(sw<=0||sh<=0)return;Graphics target=bg==null?g:bg;target.setClip(0,0,sw,sh);try{if(boot.phase==3)drawDesktop(target);else boot.draw(target,sw,sh,now==0?System.currentTimeMillis():now);}catch(Exception e){target.setColor(0x302020);target.fillRect(0,0,sw,sh);Theme.text(target,"Display error: "+e,2,2,0xffffff,sw-4);}if(buffer!=null)g.drawImage(buffer,0,0,Graphics.TOP|Graphics.LEFT);}
    int iconSize(){return Math.max(20,Theme.scale(32,sw,sh));}
    int iconStep(){return iconSize()+Theme.LH+5;}
    int iconRows(){return Math.max(1,(sh-panel*2-5)/iconStep());}
    int iconColW(){return Math.max(iconSize()+10,Theme.FONT.stringWidth("Computer")+8);}
    int iconX(int i){return 6+i/iconRows()*iconColW();}
    int iconY(int i){return panel+5+i%iconRows()*iconStep();}
    int iconAt(int x,int y){for(int i=0;i<3;i++){int a=iconX(i),b=iconY(i);if(x>=a-3&&x<a+iconColW()-3&&y>=b-2&&y<b+iconStep()-2)return i;}return -1;}
    int menuW(){return Math.min(sw,Math.max(Theme.FONT.stringWidth("Change Background")+22,Theme.scale(158,sw,sh)));}
    int rowH(){return Math.max(Theme.LH+3,Theme.scale(22,sw,sh));}
    int tabW(){return Math.max(22,(sw-workStart())/4);}
    int workStart(){return Math.max(sw/2,sw-(Math.max(9,Theme.scale(15,sw,sh))*4+16));}
    int workspaceCell(){return Math.max(5,(sw-workStart()-14)/4);}
    int menuEnd(int i){int avail=sw-clockWidth();if(sw<205)return avail*(i+1)/3;int a=Theme.FONT.stringWidth("Applications")+8,b=Theme.FONT.stringWidth("Places")+8,c=Theme.FONT.stringWidth("System")+8;int sum=a+b+c;return avail*(i==0?a:i==1?a+b:sum)/sum;}
    int menuStart(int i){return i==0?0:menuEnd(i-1);}
    int menuAt(int x){for(int i=0;i<3;i++)if(x<menuEnd(i))return i;return -1;}
    int clockWidth(){return Math.min(sw/2,Theme.FONT.stringWidth(clock)+6+(sw>=240?27:0)+(sw>=320?Theme.FONT.stringWidth("ubuntu")+4:0));}
    void drawDesktop(Graphics g){
        if(wall!=null)g.drawImage(wall,0,0,Graphics.TOP|Graphics.LEFT);else Theme.wallpaper(g,sw,sh,wallpaper);
        int s=iconSize();for(int i=0;i<3;i++){int x=iconX(i),y=iconY(i);if(i==selectedIcon){g.setColor(0x86546d);g.fillRoundRect(x-3,y-2,iconColW()-2,iconStep()-1,4,4);}Theme.icon(g,i,x+(iconColW()-s)/2-3,y,s);int tx=x+(iconColW()-Theme.FONT.stringWidth(ICONS[i]))/2-3;Theme.text(g,ICONS[i],tx+1,y+s+1,0x241420,iconColW());Theme.text(g,ICONS[i],tx,y+s,0xffffff,iconColW());}
        for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized)z.draw(g,z==active,bar,typing&&z==active);}
        Theme.grad(g,0,0,sw,panel,0x514744,0x272322);Theme.grad(g,0,sh-panel,sw,panel,0x4b4240,0x292523);
        int y=(panel-Theme.FONT.getHeight())/2;
        if(menu>=0&&menu<3){g.setColor(Theme.PURPLE);g.fillRect(menuStart(menu),0,menuEnd(menu)-menuStart(menu),panel);}
        Theme.text(g,sw<205?"Apps":"Applications",2,y,0xffffff,menuEnd(0)-3);Theme.text(g,"Places",menuStart(1)+2,y,0xffffff,menuEnd(1)-menuStart(1)-3);Theme.text(g,sw<170?"Sys":"System",menuStart(2)+2,y,0xffffff,menuEnd(2)-menuStart(2)-3);
        Theme.text(g,clock,sw-Theme.FONT.stringWidth(clock)-3,y,0xffffff,Theme.FONT.stringWidth(clock)+1);
        if(sw>=240){int bx=sw-clockWidth()+2;g.setColor(0xbfc6bf);for(int i=0;i<3;i++)g.fillRect(bx+i*3,panel-5-i*3,2,3+i*3);g.fillTriangle(bx+13,panel/2,bx+19,panel/2-4,bx+19,panel/2+4);g.drawArc(bx+17,panel/2-5,10,10,-70,140);if(sw>=320)Theme.text(g,"ubuntu",bx+29,y,0xffffff,Math.max(0,clockWidth()-29-Theme.FONT.stringWidth(clock)-4));}
        int count=visibleCount(),tw=Math.max(1,(workStart()-3)/Math.max(1,count)),j=0;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space!=space)continue;int x=2+j++*tw;Theme.grad(g,x,sh-panel+2,tw-2,panel-4,z==active&&!z.minimized?0x796160:0x554b49,z==active&&!z.minimized?0x5b393e:0x383130);Theme.text(g,z.app.title,x+2,sh-panel+y,0xffffff,tw-5);}
        int cell=workspaceCell(),wx=workStart();for(int i=0;i<4;i++){int x=wx+i*cell;g.setColor(i==space?0xa35d73:0x67575a);g.fillRect(x,sh-panel+3,cell-2,panel-6);for(int j2=0;j2<windows.size();j2++){Window z=(Window)windows.elementAt(j2);if(z.space==i&&!z.minimized){g.setColor(0xc8b5b4);g.fillRect(x+z.x*Math.max(1,cell-3)/sw,sh-panel+4+z.y*Math.max(1,panel-8)/sh,Math.max(1,z.w*Math.max(1,cell-3)/sw),Math.max(1,z.h*Math.max(1,panel-8)/sh));}}g.setColor(0xaca19e);g.drawRect(x,sh-panel+3,cell-2,panel-7);}
        Theme.icon(g,1,sw-13,sh-panel+2,12);
        if(typing&&active!=null){g.setColor(Theme.ORANGE);g.fillRect(0,sh-panel,Math.min(workStart(),3),panel);}
        if(menu>=0)drawMenu(g);
        if(now<noticeUntil){g.setColor(0x342c2c);g.fillRect(2,sh-panel-Theme.LH-2,sw-4,Theme.LH+1);Theme.text(g,notice,4,sh-panel-Theme.LH-1,0xffffff,sw-8);}
        cursor.draw(g,Math.max(9,Theme.scale(15,sw,sh)));
    }
    int visibleCount(){int n=0;for(int i=0;i<windows.size();i++)if(((Window)windows.elementAt(i)).space==space)n++;return n;}
    String[] items(){if(menu==3)return CONTEXT;return submenu>=0?SUB[submenu]:MENUS[menu];}
    int menuRows(){return Math.max(1,Math.min(items().length,(sh-panel*2)/rowH()));}
    void positionMenu(){menuIndex=Theme.limit(menuIndex,0,items().length-1);int rows=menuRows();menuOffset=Theme.limit(menuOffset,0,Math.max(0,items().length-rows));if(menuIndex<menuOffset)menuOffset=menuIndex;if(menuIndex>=menuOffset+rows)menuOffset=menuIndex-rows+1;mx=Theme.limit(mx,0,sw-menuW());my=Theme.limit(my,panel,sh-panel-rowH()*rows);}
    void drawMenu(Graphics g){String[] a=items();int w=menuW(),rh=rowH(),rows=menuRows();g.setColor(0x352b2a);g.fillRect(mx+2,my+2,w,rh*rows);g.setColor(Theme.PAPER);g.fillRect(mx,my,w,rh*rows);for(int j=0;j<rows;j++){int i=menuOffset+j,y=my+j*rh;boolean hi=i==menuIndex;if(hi)Theme.grad(g,mx,y,w,rh,0xef985b,0xa04d6b);Theme.icon(g,menu==1?3:menu==0&&submenu<0?3:5,mx+3,y+2,Math.max(12,rh-5));Theme.text(g,a[i],mx+rh+1,y+(rh-Theme.FONT.getHeight())/2,hi?0xffffff:Theme.INK,w-rh-5);}g.setColor(0x6b5b54);g.drawRect(mx,my,w-1,rh*rows-1);if(menuOffset>0)g.fillTriangle(mx+w-8,my+2,mx+w-12,my+6,mx+w-4,my+6);if(menuOffset+rows<a.length)g.fillTriangle(mx+w-8,my+rh*rows-2,mx+w-12,my+rh*rows-6,mx+w-4,my+rh*rows-6);}
    void openMenu(int m,int x,int y){menu=m;submenu=-1;menuIndex=menuOffset=0;mx=x;my=y;positionMenu();}
    void selectMenu(int i){if(i<0||i>=items().length)return;if(menu==0&&submenu<0){submenu=i;menuIndex=menuOffset=0;positionMenu();return;}String item=items()[i];menu=-1;submenu=-1;launch(item);}
    void menuBack(){if(submenu>=0){menuIndex=submenu;submenu=-1;menuOffset=0;positionMenu();}else menu=-1;}
    boolean menuKey(int k,int a){if(menu<0)return false;if(k==-6||k==-7||k==KEY_NUM1){menuBack();return true;}int d=motion(k,a);if(d==UP||d==DOWN){menuIndex=(menuIndex+items().length+(d==UP?-1:1))%items().length;positionMenu();cursor.x=mx+5;cursor.y=my+(menuIndex-menuOffset)*rowH()+rowH()/2;return true;}if(d==LEFT){menuBack();return true;}if(d==RIGHT||fire(k,a)){selectMenu(menuIndex);return true;}return false;}
    void launch(String item){
        if(item.equals("Terminal")||item.equals("Open Terminal"))open(new TerminalApp(this));
        else if(item.equals("Text Editor")||item.equals("New Text File"))open(new EditorApp(this,Vfs.HOME+"/Documents/notes.txt"));
        else if(item.equals("Calculator"))open(new CalcApp(this));
        else if(item.equals("Clock"))open(new ClockApp(this));
        else if(item.equals("About Ubuntu"))open(new AboutApp(this));
        else if(item.equals("Preferences"))open(new SettingsApp(this));
        else if(item.equals("Keyboard Help"))open(new HelpApp(this));
        else if(item.equals("Diagnostics"))open(new DiagnosticsApp(this));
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
    void open(App app){if(windows.size()>=10){message("Too many open windows");return;}int offset=(windows.size()%4)*Math.max(4,Theme.scale(8,sw,sh));int w=sw-Math.max(8,sw/12),h=sh-2*panel-Math.max(6,sh/10);Window z=new Window(app,(sw-w)/2+offset/2,panel+offset,w,h,space);z.fit(sw,sh,panel);if(sw<=176){z.maximize(sw,sh,panel);}windows.addElement(z);active=z;typing=false;menu=-1;showDesktop=false;desktopShown[space]=false;cursor.x=z.x+z.w/2;cursor.y=z.y+bar+Math.max(1,(z.h-bar)/2);}
    void focus(Window z){if(z==null)return;windows.removeElement(z);windows.addElement(z);active=z;z.minimized=false;z.hiddenByDesktop=false;typing=false;}
    void pick(){active=null;typing=false;for(int i=windows.size()-1;i>=0;i--){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized){active=z;break;}}}
    void close(){if(active!=null){active.app.close();windows.removeElement(active);pick();}}
    void minimize(){if(active!=null){active.minimized=true;pick();}}
    void minAll(){showDesktop=desktopShown[space]=!desktopShown[space];for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space){if(showDesktop){z.hiddenByDesktop=!z.minimized;z.minimized=true;}else if(z.hiddenByDesktop){z.minimized=false;z.hiddenByDesktop=false;}}}pick();}
    void switchWindow(){if(windows.size()==0)return;Window old=active;for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space&&z!=old){focus(z);return;}}if(old==null){for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space){focus(z);return;}}}}
    void changeWall(){wallpaper=(wallpaper+1)%4;makeWall();savePrefs();}
    void savePrefs(){prefs.wallpaper=wallpaper;prefs.speed=cursor.maxSpeed;if(!prefs.save())message("Settings: RMS unavailable");}
    void lock(){typing=false;cursor.stop();menu=-1;boot.lock(now);}
    Window at(int x,int y){for(int i=windows.size()-1;i>=0;i--){Window z=(Window)windows.elementAt(i);if(z.space==space&&!z.minimized&&z.hit(x,y))return z;}return null;}
    void down(){cursor.fire=true;moved=false;fireAt=System.currentTimeMillis();dragWindow=null;dragApp=null;resizeWindow=null;Window z=at(cursor.x,cursor.y);if(menu<0&&z!=null){boolean wasTyping=typing&&z==active;if(z!=active)focus(z);else typing=wasTyping;if(!z.maximized&&cursor.x>=z.x+z.w-8&&cursor.y>=z.y+z.h-8){resizeWindow=z;resizeW=z.w;resizeH=z.h;dragX=cursor.x;dragY=cursor.y;}else if(cursor.y<z.y+bar&&z.control(cursor.x,bar)<0){dragWindow=z;dragX=cursor.x-z.x;dragY=cursor.y-z.y;}else if(cursor.y>=z.y+bar&&z.app instanceof EditorApp){dragApp=z.app;z.app.click(cursor.x-z.x-1,cursor.y-z.y-bar,z.w-2,z.h-bar-1,false);}}}
    void up(){if(!cursor.fire)return;cursor.fire=false;dragWindow=null;dragApp=null;resizeWindow=null;if(!moved)click();moved=false;}
    void click(){
        int x=cursor.x,y=cursor.y;long t=System.currentTimeMillis();boolean twice=t-lastClick<Theme.DOUBLE_CLICK&&Math.abs(x-lastX)<=4&&Math.abs(y-lastY)<=4;lastClick=twice?0:t;lastX=x;lastY=y;
        if(menu>=0){String[] a=items();if(x>=mx&&x<mx+menuW()&&y>=my&&y<my+menuRows()*rowH()){selectMenu(menuOffset+(y-my)/rowH());return;}menu=-1;return;}
        if(y<panel){int m=menuAt(x);if(m>=0)openMenu(m,menuStart(m),panel);else launch("Clock");return;}
        if(y>=sh-panel){if(x>=sw-14){launch("Trash");return;}if(x>=workStart()){space=Theme.limit((x-workStart())/workspaceCell(),0,3);showDesktop=desktopShown[space];pick();return;}int n=0,tw=Math.max(1,(workStart()-3)/Math.max(1,visibleCount()));int wanted=Math.max(0,(x-2)/tw);for(int i=0;i<windows.size();i++){Window z=(Window)windows.elementAt(i);if(z.space==space&&n++==wanted){if(active==z&&!z.minimized)minimize();else focus(z);return;}}return;}
        Window z=at(x,y);if(z!=null){if(active!=z)focus(z);if(y<z.y+bar){int c=z.control(x,bar);if(c==0)close();else if(c==1)minimize();else if(c==2||twice)z.maximize(sw,sh,panel);return;}z.app.click(x-z.x-1,y-z.y-bar,z.w-2,z.h-bar-1,twice);if(z==active&&z.app.wantsInput()){typing=true;cursor.direction(0,0,t);message("Input mode - R exits");}return;}
        typing=false;int i=iconAt(x,y);selectedIcon=i;if(i>=0&&(twice||prefs.singleClick))launch(i==0?"Home Folder":i==1?"Trash":"Computer");
    }
    int action(int k){if(k==-1)return UP;if(k==-2)return DOWN;if(k==-3)return LEFT;if(k==-4)return RIGHT;if(k==-5||k==10||k==13)return FIRE;try{return getGameAction(k);}catch(IllegalArgumentException ex){return 0;}}
    int motion(int k,int a){if(k==KEY_NUM2)return UP;if(k==KEY_NUM8)return DOWN;if(k==KEY_NUM4)return LEFT;if(k==KEY_NUM6)return RIGHT;if(k>=KEY_NUM0&&k<=KEY_NUM9)return 0;return a;}
    boolean fire(int k,int a){return k==KEY_NUM5||k<0&&a==FIRE||k==10||k==13;}
    protected synchronized void keyPressed(int k){
        long t=System.currentTimeMillis();int a=action(k);
        if(boot.phase==0){if(fire(k,a))boot.phase=1;return;}
        if(boot.phase==1){if(k==KEY_POUND||k<0&&a==FIRE||k==10||k==13||k==-7){boot.login(t);return;}if(k>=KEY_NUM0&&k<=KEY_NUM9)boot.password.digit(k-KEY_NUM0,t);else if(k==-6||k==-8||k==8||k==127)boot.password.back();else if(k==KEY_STAR)boot.password.put(' ');return;}
        if(boot.phase!=3)return;
        if(typing&&active!=null){if(k==-7){typing=false;active.app.input(-7,0,t);message("Mouse mode");return;}active.app.input(k,a,t);return;}
        if(menuKey(k,a))return;
        if(k==-6){Window z=at(cursor.x,cursor.y);if(z!=null&&cursor.y>=z.y+bar&&z.app.rightClick(cursor.x-z.x-1,cursor.y-z.y-bar,z.w-2,z.h-bar-1))return;openMenu(3,cursor.x,cursor.y);return;}if(k==-7){switchWindow();return;}
        if(k==KEY_NUM1){if(menu==0)menu=-1;else{openMenu(0,0,panel);cursor.x=mx+5;cursor.y=my+rowH()/2;}return;}
        if(k==KEY_NUM3){launch("Clock");return;}if(k==KEY_NUM7){minAll();return;}if(k==KEY_NUM9){close();return;}if(k==KEY_STAR){changeWall();return;}if(k==KEY_POUND){lock();return;}
        if(fire(k,a)){if(!cursor.fire)down();return;}
        int d=motion(k,a);if(d==UP||d==DOWN||d==LEFT||d==RIGHT){heldKey=k;cursor.direction(d==LEFT?-1:d==RIGHT?1:0,d==UP?-1:d==DOWN?1:0,t);moveCursor(t);}
    }
    protected synchronized void keyReleased(int k){if(k==heldKey){heldKey=0;cursor.direction(0,0,System.currentTimeMillis());}if(boot.phase==3&&cursor.fire&&fire(k,action(k)))up();}
    protected synchronized void pointerPressed(int x,int y){if(boot.phase==1){boot.login(System.currentTimeMillis());return;}if(boot.phase!=3)return;pointerDown=true;cursor.x=Theme.limit(x,0,sw-1);cursor.y=Theme.limit(y,0,sh-1);down();}
    protected synchronized void pointerDragged(int x,int y){if(!pointerDown||boot.phase!=3)return;cursor.x=Theme.limit(x,0,sw-1);cursor.y=Theme.limit(y,0,sh-1);moved=true;if(resizeWindow!=null&&!resizeWindow.maximized){resizeWindow.w=resizeW+cursor.x-dragX;resizeWindow.h=resizeH+cursor.y-dragY;resizeWindow.fit(sw,sh,panel);}else if(dragWindow!=null&&!dragWindow.maximized){dragWindow.x=cursor.x-dragX;dragWindow.y=cursor.y-dragY;dragWindow.fit(sw,sh,panel);}else if(dragApp!=null&&active!=null)dragApp.drag(cursor.x-active.x-1,cursor.y-active.y-bar,active.w-2,active.h-bar-1);}
    protected synchronized void pointerReleased(int x,int y){if(!pointerDown)return;pointerDown=false;if(boot.phase==3)up();}
    protected synchronized void keyRepeated(int k){if(menu>=0&&!typing){int a=action(k);if(motion(k,a)==UP||motion(k,a)==DOWN)menuKey(k,a);return;}if(typing&&(k==-8||k==-6||k==8||k==127)&&active!=null)active.app.input(k,action(k),System.currentTimeMillis());}
}
