import javax.microedition.lcdui.*;
final class BrowserApp extends App {
    final TextInput url=new TextInput();String address="http://localhost/";
    BrowserApp(Desktop d){super(d,"Mozilla Firefox");url.set(address);}
    boolean wantsInput(){return true;}
    void tick(long t){url.tick(t);}
    void draw(Graphics g,int w,int h,boolean f){g.setColor(0xffffff);g.fillRect(0,0,w,h);Theme.grad(g,0,0,w,Theme.LH*2+6,0xe8e5df,0xc8c3bc);Theme.text(g,"<  >  Reload   Home",3,1,Theme.INK,w-6);g.setColor(0xffffff);g.fillRect(3,Theme.LH+2,w-6,Theme.LH+2);String s=url.value();int n=0;while(n<s.length()&&Theme.FONT.substringWidth(s,n,s.length()-n)>w-12)n++;Theme.text(g,s.substring(n),5,Theme.LH+3,Theme.INK,w-10);Theme.text(g,"It works!",5,Theme.LH*2+12,0x242424,w-10);Theme.text(g,"Ubuntu Apache2",5,Theme.LH*3+12,0x555555,w-10);Theme.text(g,"Local preview",5,Theme.LH*4+12,0x555555,w-10);Theme.text(g,"# Go  |  Offline",3,h-Theme.LH,Theme.INK,w-6);}
    void click(int x,int y,int w,int h,boolean twice){if(y<Theme.LH&&x>w/2){address="http://localhost/";url.set(address);}}
    void input(int k,int a,long now){if(k==Canvas.KEY_POUND||k==-5||k==13){address=url.value();desktop.message("Local page: "+address);return;}if(k>=Canvas.KEY_NUM0&&k<=Canvas.KEY_NUM9)url.digit(k-Canvas.KEY_NUM0,now);else if(k==-6||k==-8||k==8||k==127)url.back();else if(k==Canvas.KEY_STAR)url.put('/');else if(a==Canvas.LEFT)url.select(url.caret-1,false);else if(a==Canvas.RIGHT)url.select(url.caret+1,false);}
}
