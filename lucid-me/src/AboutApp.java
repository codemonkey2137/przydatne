import javax.microedition.lcdui.Graphics;
final class AboutApp extends App {
    static final String[] INFO={"Ubuntu 10.04.4 LTS","Lucid Lynx","GNOME 2.30.2","Linux 2.6.32-74-generic","CPU: Intel Atom 1.6 GHz","RAM: 256 MiB","Disk: 8 GB","Graphics: Intel GMA","Humanity to others."};
    int scroll;
    AboutApp(Desktop d){super(d,"About Ubuntu");}
    void draw(Graphics g,int w,int h,boolean focus){g.setColor(Theme.PAPER);g.fillRect(0,0,w,h);Theme.logo(g,w/2,18,12,Theme.ORANGE);int y=34;for(int i=scroll;i<INFO.length&&y<h-Theme.LH;i++,y+=Theme.LH)Theme.text(g,INFO[i],5,y,Theme.INK,w-10);Theme.grad(g,0,h-Theme.LH,w,Theme.LH,0xd9d3ca,0xc2bcb5);Theme.text(g,"< Previous   Next >",3,h-Theme.LH,Theme.INK,w-6);}
    void click(int x,int y,int w,int h,boolean twice){if(y>=h-Theme.LH)scroll=Theme.limit(scroll+(x<w/2?-1:1),0,INFO.length-1);}
}
