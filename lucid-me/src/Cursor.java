import javax.microedition.lcdui.Graphics;
final class Cursor {
    int x,y,dx,dy,maxSpeed=Theme.MAX_SPEED;long since;boolean fire,drag;
    void direction(int a,int b,long now){if(a!=dx||b!=dy){dx=a;dy=b;since=now;}}
    void stop(){dx=dy=0;fire=drag=false;}
    boolean tick(int w,int h,long now){
        int speed=Math.min(maxSpeed,1+(int)((now-since)/180));
        int a=Theme.limit(x+dx*speed,0,w-1),b=Theme.limit(y+dy*speed,0,h-1);
        boolean changed=a!=x||b!=y;x=a;y=b;return changed;
    }
    void draw(Graphics g,int size){
        int s=Math.max(8,size);g.setColor(0x111111);
        g.fillTriangle(x,y,x,y+s,x+s*2/3,y+s*2/3);
        g.fillTriangle(x+2,y+s/2,x+s/2+2,y+s+2,x+s*2/3,y+s-1);
        g.setColor(0xffffff);g.fillTriangle(x+1,y+2,x+1,y+s-2,x+s*2/3-2,y+s*2/3);
        g.drawLine(x+s/4,y+s/2,x+s/2,y+s);
    }
}
