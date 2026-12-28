import javax.microedition.lcdui.Graphics;
final class Boot {
    static final String[] LOG={"Linux version 2.6.32-74-generic","BIOS: physical RAM map","Initializing cgroup subsys","CPU: Intel Atom processor","ACPI: Interpreter enabled","PCI: Probing hardware","[ OK ] Starting udev","[ OK ] Loading kernel modules","[ OK ] Checking root filesystem","[ OK ] Mounting local filesystems","[ OK ] Starting system logger","[ OK ] Starting D-Bus","[ OK ] Starting NetworkManager","[ OK ] Starting display manager","[ OK ] Starting GNOME session"};
    int phase;long start=System.currentTimeMillis();boolean locked;
    final TextInput password=new TextInput();
    void login(long now){password.set("");phase=2;start=now;}
    void lock(long now){locked=true;password.set("");phase=1;start=now;}
    void shutdown(long now){phase=4;start=now;}
    void tick(long now){password.tick(now);if(phase==0&&now-start>=4800){phase=1;start=now;}if(phase==2&&now-start>=850){phase=3;}}
    void draw(Graphics g,int w,int h,long now){
        g.setColor(0x09080a);g.fillRect(0,0,w,h);int m=w/2,cy=h/2,lh=Theme.LH;long age=Math.max(0,now-start);
        if(phase==0){
            if(age<2600){int count=Math.min(LOG.length,1+(int)(age/160)),rows=Math.max(1,(h-lh*2)/8),first=Math.max(0,count-rows);for(int i=first;i<count;i++)Theme.micro(g,LOG[i],2,2+(i-first)*8,i>=6?0xa5d890:0xd9dad6,w-4,1);Theme.micro(g,"Booting Lucid Lynx",2,h-12,0xe68b50,w-4,1);return;}
            g.setColor(0x2c112c);g.fillRect(0,0,w,h);Theme.logo(g,m,cy-24,Math.max(14,Math.min(w,h)/9),0xf5e7db);Theme.center(g,"ubuntu",m,cy+3,0xffffff);int bw=w*2/3;Theme.grad(g,m-bw/2,cy+lh+12,bw,5,0x352136,0x52273f);Theme.grad(g,m-bw/2,cy+lh+12,(int)(bw*Math.min(2200,age-2600)/2200),5,0xf18a46,0x9a3e79);
        }else if(phase==1){
            Theme.wallpaper(g,w,h,0);int bw=Math.min(w-10,230),bh=Math.min(h-8,lh*4+42),x=(w-bw)/2,y=(h-bh)/2;
            g.setColor(0x35272f);g.fillRoundRect(x+2,y+3,bw,bh,7,7);Theme.grad(g,x,y,bw,bh,0x54484a,0x30292b);
            Theme.text(g,locked?"Unlock screen":"Ubuntu 10.04 LTS",x+5,y+4,0xffffff,bw-10);
            int av=Math.min(25,Math.max(16,bh-lh*3-14)),ay=y+lh+6;
            g.setColor(0xb9a7a4);g.fillRoundRect(x+7,ay,av,av,3,3);g.setColor(0x69565c);g.fillArc(x+7+av/3,ay+3,av/3,av/3,0,360);g.fillArc(x+7+av/5,ay+av/2,av*3/5,av/2,0,180);
            Theme.text(g,"ubuntu",x+av+12,ay+2,0xffffff,bw-av-16);
            int yy=ay+av+4;g.setColor(0xf4f1ed);g.fillRect(x+6,yy,bw-12,lh+2);int n=Math.min(15,password.data.length());Theme.text(g,n==0?"Password":"***************".substring(0,n),x+9,yy+1,0x403332,bw-18);
            Theme.grad(g,x+6,yy+lh+5,bw-12,lh,0x91777a,0x59464c);Theme.center(g,"OK / # : Log In",m,yy+lh+5,0xffffff);
        }else{Theme.logo(g,m,cy-21,16,Theme.ORANGE);Theme.center(g,phase==4?"Shutting down...":"Welcome",m,cy+7,0xffffff);}
    }
}
