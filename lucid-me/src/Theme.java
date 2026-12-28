import javax.microedition.lcdui.*;
public final class Theme {
    static final int PANEL=0x302b29, DARK=0x201c1b, ORANGE=0xe97036, PURPLE=0x772953, PAPER=0xf0ede8, INK=0x302a28;
    static final int FPS=20, MAX_SPEED=8, DOUBLE_CLICK=400, TAP_MS=750;
    static final Font FONT=Font.getFont(Font.FACE_SYSTEM,Font.STYLE_PLAIN,Font.SIZE_SMALL);
    static final Font BOLD=Font.getFont(Font.FACE_SYSTEM,Font.STYLE_BOLD,Font.SIZE_SMALL);
    static final Font MONO=Font.getFont(Font.FACE_MONOSPACE,Font.STYLE_PLAIN,Font.SIZE_SMALL);
    static final int LH=FONT.getHeight()+2;
    static int limit(int n,int a,int b){return Math.max(a,Math.min(n,Math.max(a,b)));}
    static int scale(int n,int w,int h){return Math.max(1,n*Math.min(w,h)/240);}
    static int mix(int a,int b,int k,int max){if(max<=0)return a;int r=((a>>16&255)*(max-k)+(b>>16&255)*k)/max;int g=((a>>8&255)*(max-k)+(b>>8&255)*k)/max;int bl=((a&255)*(max-k)+(b&255)*k)/max;return r<<16|g<<8|bl;}
    static void grad(Graphics g,int x,int y,int w,int h,int a,int b){
        if(w<=0||h<=0)return;
        for(int i=0;i<h;i++){g.setColor(mix(a,b,i,h-1));g.drawLine(x,y+i,x+w-1,y+i);}
    }
    static void text(Graphics g,String s,int x,int y,int color,int max){
        if(max<=0||s==null)return;g.setFont(FONT);g.setColor(color);
        int n=s.length();while(n>0&&FONT.substringWidth(s,0,n)>max)n--;
        if(n>0)g.drawSubstring(s,0,n,x,y,Graphics.TOP|Graphics.LEFT);
    }
    static void center(Graphics g,String s,int x,int y,int color){g.setFont(FONT);g.setColor(color);g.drawString(s,x,y,Graphics.TOP|Graphics.HCENTER);}
    static void logo(Graphics g,int x,int y,int r,int color){
        g.setColor(color);int t=Math.max(2,r/4);
        for(int i=0;i<t;i++)g.drawArc(x-r+i,y-r+i,2*(r-i),2*(r-i),0,360);
        int d=Math.max(4,r/2);int dx=r*7/8,dy=r/2;
        g.fillArc(x-d/2,y-r-d/2,d,d,0,360);
        g.fillArc(x-dx-d/2,y+dy-d/2,d,d,0,360);
        g.fillArc(x+dx-d/2,y+dy-d/2,d,d,0,360);
    }
    // Compact 5x7 uppercase bitmap font for the boot console.
    static final String GLYPHS=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789[]:.-/()";
    static final long[] BITS={0x0L,0x3a31fc631L,0x7a31f463eL,0x3e108420fL,0x7a318c63eL,0x7e10f421fL,0x7e10f4210L,0x3e10bc62fL,0x4631fc631L,0x38842108eL,0x1c4214a4cL,0x4654c5251L,0x42108421fL,0x4775ac631L,0x47359c631L,0x3a318c62eL,0x7a31f4210L,0x3a318d64dL,0x7a31f5251L,0x3e107043eL,0x7c8421084L,0x46318c62eL,0x46318c544L,0x4631ad771L,0x462a22a31L,0x462a21084L,0x7c222221fL,0x3a33ae62eL,0x11842108eL,0x3a211111fL,0x78217043eL,0x8ca97c42L,0x7e10f043eL,0x3a10f462eL,0x7c2222108L,0x3a317462eL,0x3a317842eL,0x39084210eL,0x38421084eL,0x8401080L,0x84L,0xf8000L,0x42222210L,0x88842082L,0x208210888L};
    static void micro(Graphics g,String s,int x,int y,int color,int max,int scale){g.setColor(color);for(int i=0;i<s.length()&&(i+1)*6*scale<=max;i++){char c=Character.toUpperCase(s.charAt(i));int ix=GLYPHS.indexOf(c);if(ix<0)ix=0;long b=BITS[ix];for(int row=0;row<7;row++)for(int col=0;col<5;col++)if(((b >>> ((6-row)*5+4-col))&1)!=0)g.fillRect(x+(i*6+col)*scale,y+row*scale,scale,scale);}}
    static void wallpaper(Graphics g,int w,int h,int variant){
        int a=variant==0?0x2c102d:variant==1?0x252031:variant==2?0x471525:0x181818;
        int b=variant==0?0xa6624e:variant==1?0x4c5860:variant==2?0xb06342:0x3c3937;
        grad(g,0,0,w,h,a,b);
        if(variant==3)return;
        for(int i=0;i<13;i++){
            int cx=(i*67+31)%w,cy=(i*97+53)%h,r=Math.max(5,Math.min(w,h)*(8+i%6*4)/100);
            int c=mix(mix(a,b,cy,h),0xd6a087,1,7+i%4);
            for(int layer=0;layer<5;layer++){int rr=Math.max(2,r-layer*Math.max(1,r/9));g.setColor(mix(mix(a,b,cy,h),c,layer+1,5));g.fillArc(cx-rr,cy-rr,rr*2,rr*2,0,360);}
        }
    }
    static void icon(Graphics g,int kind,int x,int y,int s){
        s=Math.max(12,s);
        if(kind==0||kind==3){g.setColor(0x75492c);g.fillRoundRect(x,y+s/4,s,s*3/4,3,3);g.setColor(0xc48e45);g.fillRect(x+2,y+s/8,s/2,s/4);grad(g,x+1,y+s/3,s-2,s*2/3-1,0xf3cb83,0xba7c31);}
        else if(kind==1){g.setColor(0x999b97);g.fillRoundRect(x+s/5,y+s/4,s*3/5,s*3/4,3,3);g.setColor(0xe4e3df);g.fillRect(x+s/8,y+s/5,s*3/4,3);g.setColor(0x555853);for(int i=2;i<=4;i++)g.drawLine(x+s*i/6,y+s/3,x+s*i/6,y+s*7/8);}
        else if(kind==2){g.setColor(0x292c2c);g.fillRoundRect(x,y,s,s*3/4,4,4);grad(g,x+3,y+3,s-6,s*3/4-6,0x597c9b,0x233d55);g.setColor(0xaaa9a1);g.fillRect(x+s/3,y+s*3/4,s/3,s/6);g.fillRect(x+s/5,y+s*9/10,s*3/5,2);}
        else if(kind==4){g.setColor(0xf9f8f2);g.fillRect(x+s/6,y,s*2/3,s-1);g.setColor(0xa6a39c);g.drawRect(x+s/6,y,s*2/3,s-1);for(int i=4;i<s-2;i+=4)g.drawLine(x+s/4,y+i,x+s*3/4,y+i);}
        else {g.setColor(0x383330);g.fillRoundRect(x,y,s,s,4,4);g.setColor(0x9ae56e);g.drawLine(x+3,y+4,x+s/2,y+s/2);g.drawLine(x+s/2,y+s/2,x+3,y+s-4);g.drawLine(x+s/2,y+s-4,x+s-3,y+s-4);}
    }
}
