import javax.microedition.lcdui.Graphics;
abstract class App {
    final Desktop desktop;final String title;
    App(Desktop d,String t){desktop=d;title=t;}
    abstract void draw(Graphics g,int w,int h,boolean focused);
    void tick(long now){}
    void click(int x,int y,int w,int h,boolean twice){}
    boolean rightClick(int x,int y,int w,int h){return false;}
    void drag(int x,int y,int w,int h){}
    boolean wantsInput(){return false;}
    void input(int key,int action,long now){}
    void close(){}
}
