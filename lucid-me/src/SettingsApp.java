import javax.microedition.lcdui.Graphics;
final class SettingsApp extends App {
    static final String[] WALL={"Lucid","Slate","Warm","Solid"};
    SettingsApp(Desktop d){super(d,"Preferences");}
    void draw(Graphics g,int w,int h,boolean focus){g.setColor(Theme.PAPER);g.fillRect(0,0,w,h);int r=Math.max(Theme.LH+4,h/4);row(g,w,0,r,"Wallpaper",WALL[desktop.wallpaper]);row(g,w,r,r,"Cursor speed",""+desktop.cursor.maxSpeed);row(g,w,r*2,r,"Open icons",desktop.prefs.singleClick?"Single click":"Double click");row(g,w,r*3,Math.max(Theme.LH,h-r*3),"Restore defaults","Reset");}
    void row(Graphics g,int w,int y,int h,String label,String val){Theme.grad(g,1,y,w-2,h-1,0xfaf8f3,0xddd5ce);Theme.text(g,label,4,y+2,Theme.INK,w-8);Theme.text(g,"< "+val+" >",4,y+Math.max(Theme.LH,h-Theme.LH-2),Theme.PURPLE,w-8);}
    void click(int x,int y,int w,int h,boolean twice){int r=Math.max(Theme.LH+4,h/4),n=Math.min(3,y/r),dir=x<w/2?-1:1;if(n==0){desktop.wallpaper=(desktop.wallpaper+4+dir)%4;desktop.makeWall();}else if(n==1)desktop.cursor.maxSpeed=Theme.limit(desktop.cursor.maxSpeed+dir,1,8);else if(n==2)desktop.prefs.singleClick=!desktop.prefs.singleClick;else{desktop.wallpaper=0;desktop.cursor.maxSpeed=8;desktop.prefs.singleClick=false;desktop.makeWall();}desktop.savePrefs();}
}
