import javax.microedition.lcdui.Graphics;
final class Window {
    final App app;int x,y,w,h,space,rx,ry,rw,rh;boolean minimized,maximized,hiddenByDesktop;
    Window(App a,int x,int y,int w,int h,int s){app=a;this.x=x;this.y=y;this.w=w;this.h=h;space=s;}
    boolean hit(int a,int b){return a>=x&&a<x+w&&b>=y&&b<y+h;}
    void fit(int sw,int sh,int panel){w=Theme.limit(w,Math.min(96,sw),sw);h=Theme.limit(h,Math.min(65,sh-panel*2),sh-panel*2);x=Theme.limit(x,0,sw-w);y=Theme.limit(y,panel,sh-panel-h);if(maximized){x=0;y=panel;w=sw;h=sh-panel*2;}}
    void maximize(int sw,int sh,int panel){if(!maximized){rx=x;ry=y;rw=w;rh=h;maximized=true;}else{maximized=false;x=rx;y=ry;w=rw;h=rh;}fit(sw,sh,panel);}
    int control(int px,int bar){int n=px-x;if(n<0)return -1;int s=Math.max(10,bar-3);return n<3+s*3?(n-3<0?-1:(n-3)/s):-1;}
    void draw(Graphics g,boolean active,int bar,boolean typing){
        g.setColor(0x30212a);g.fillRect(x+3,y+3,w,h);g.setColor(Theme.PAPER);g.fillRect(x,y,w,h);
        Theme.grad(g,x,y,w,bar,active?0x51463f:0x716966,active?0x302927:0x514b49);
        int s=Math.max(10,bar-3),r=Math.max(7,s-2);
        for(int i=0;i<3;i++){int a=x+3+i*s,b=y+(bar-r)/2;g.setColor(i==0?0xc55334:0x77606c);g.fillArc(a,b,r,r,0,360);g.setColor(0xc5aaa4);g.drawArc(a,b,r-1,r-1,0,360);g.setColor(0xffffff);int m=a+r/2,n=b+r/2;if(i==0){g.drawLine(m-2,n-2,m+2,n+2);g.drawLine(m-2,n+2,m+2,n-2);}else if(i==1)g.drawLine(m-2,n+1,m+2,n+1);else g.drawRect(m-2,n-2,4,4);}
        Theme.text(g,app.title,x+5+3*s,y+(bar-Theme.FONT.getHeight())/2,0xffffff,w-7-3*s);
        int cx=g.getClipX(),cy=g.getClipY(),cw=g.getClipWidth(),ch=g.getClipHeight();
        g.clipRect(x+1,y+bar,w-2,h-bar-1);g.translate(x+1,y+bar);
        try{app.draw(g,w-2,h-bar-1,active&&typing);}finally{g.translate(-x-1,-y-bar);g.setClip(cx,cy,cw,ch);}
        g.setColor(0x352d2c);g.drawRect(x,y,w-1,h-1);if(!maximized){g.setColor(0x80716a);for(int i=3;i<=7;i+=2)g.drawLine(x+w-i,y+h-2,x+w-2,y+h-i);}
    }
}
