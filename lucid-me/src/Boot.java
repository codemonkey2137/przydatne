import javax.microedition.lcdui.Graphics;
final class Boot {
    int phase;long start=System.currentTimeMillis();boolean locked;
    final TextInput password=new TextInput();
    void login(long now){password.set("");phase=2;start=now;}
    void lock(long now){locked=true;password.set("");phase=1;start=now;}
    void shutdown(long now){phase=4;start=now;}
    void tick(long now){password.tick(now);if(phase==0&&now-start>=4000){phase=1;start=now;}if(phase==2&&now-start>=1000){phase=3;}}
    void draw(Graphics g,int w,int h,long now){
        g.setColor(0x110d15);g.fillRect(0,0,w,h);int m=w/2,cy=h/2,lh=Theme.LH;
        if(phase==0){
            if(now-start<900){g.setColor(0x9fa19d);Theme.text(g,"Linux 2.6.32-74-generic",3,4,0xb6b8b2,w-6);Theme.text(g,"[ OK ] Starting udev",3,4+lh,0xd7d8d1,w-6);Theme.text(g,"[ OK ] Mounting filesystems",3,4+lh*2,0xd7d8d1,w-6);return;}
            Theme.logo(g,m,cy-24,Math.max(14,Math.min(w,h)/9),Theme.ORANGE);Theme.center(g,"ubuntu",m,cy+3,0xffffff);int bw=w*2/3;Theme.grad(g,m-bw/2,cy+lh+12,bw,5,0x352136,0x52273f);Theme.grad(g,m-bw/2,cy+lh+12,(int)(bw*Math.min(3100,now-start-900)/3100),5,0xf18a46,0x9a3e79);
        }else if(phase==1){
            Theme.wallpaper(g,w,h,0);int bw=Math.min(w-12,210),bh=Math.min(h-12,lh*5+27),x=(w-bw)/2,y=(h-bh)/2;
            g.setColor(0x35272f);g.fillRoundRect(x+2,y+3,bw,bh,7,7);Theme.grad(g,x,y,bw,bh,0x54484a,0x30292b);
            Theme.text(g,locked?"Unlock screen":"Ubuntu 10.04 LTS",x+5,y+4,0xffffff,bw-10);
            g.setColor(0xb9a7a4);g.fillRoundRect(x+7,y+lh+7,25,25,3,3);g.setColor(0x69565c);g.fillArc(x+15,y+lh+10,9,9,0,360);g.fillArc(x+11,y+lh+20,17,11,0,180);
            Theme.text(g,"ubuntu",x+37,y+lh+9,0xffffff,bw-40);
            int yy=y+lh+36;g.setColor(0xf4f1ed);g.fillRect(x+6,yy,bw-12,lh+2);StringBuffer mask=new StringBuffer();for(int i=0;i<Math.min(15,password.data.length());i++)mask.append('*');Theme.text(g,mask.length()==0?"Password":mask.toString(),x+9,yy+1,0x403332,bw-18);
            Theme.center(g,"OK / # : Log In",m,yy+lh+4,0xffffff);
        }else{Theme.logo(g,m,cy-21,16,Theme.ORANGE);Theme.center(g,phase==4?"Shutting down...":"Welcome",m,cy+7,0xffffff);}
    }
}
