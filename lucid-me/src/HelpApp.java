import javax.microedition.lcdui.Graphics;
final class HelpApp extends App {
    static final String[] HELP={"2 4 6 8 / arrows: mouse","5 / OK: click twice to open","Hold 5 + arrows: drag","Drag lower corner: resize","L: context / Mines flag","R: cycle windows / exit text","1: Applications; 3: clock","7: Show Desktop; 9: close","*: wallpaper; #: lock","Menu: arrows + OK, L: back","Text: multitap 0-9","L / C: backspace","Terminal: # / OK runs","gedit: # saves, * newline","Settings: click row left/right"};
    int scroll;
    HelpApp(Desktop d){super(d,"Keyboard Help");}
    void draw(Graphics g,int w,int h,boolean focus){g.setColor(Theme.PAPER);g.fillRect(0,0,w,h);int rows=Math.max(1,(h-Theme.LH)/8);for(int i=0;i<rows&&i+scroll<HELP.length;i++)Theme.micro(g,HELP[i+scroll],3,i*8+2,Theme.INK,w-6,1);Theme.grad(g,0,h-Theme.LH,w,Theme.LH,0xe8e0d9,0xcac0b7);Theme.text(g,"< Back    More >",3,h-Theme.LH,Theme.INK,w-6);}
    void click(int x,int y,int w,int h,boolean twice){scroll=Theme.limit(scroll+(x<w/2?-1:1)*Math.max(1,(h-Theme.LH)/8),0,HELP.length-1);}
}
