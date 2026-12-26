import javax.microedition.lcdui.*;
final class CalcApp extends App {
    static final String[] KEYS={"7","8","9","/","4","5","6","*","1","2","3","-","C","0","=","+"};
    String display="0";double acc;char op;boolean fresh=true,error;int cycle;
    CalcApp(Desktop d){super(d,"gcalctool");}
    boolean wantsInput(){return true;}
    void press(String s){
        if(s.equals("C")){display="0";acc=0;op=0;fresh=true;error=false;return;}
        char c=s.charAt(0);
        if(c>='0'&&c<='9'){if(error)press("C");if(fresh||display.equals("0")){display=s;fresh=false;}else if(display.length()<12)display+=s;return;}
        try{double v=Double.parseDouble(display);if(op!=0&&!fresh){if(op=='+')acc+=v;else if(op=='-')acc-=v;else if(op=='*')acc*=v;else if(v!=0)acc/=v;else throw new ArithmeticException();}else if(op==0)acc=v;display=String.valueOf(acc);if(display.endsWith(".0"))display=display.substring(0,display.length()-2);op=c=='='?0:c;fresh=true;}
        catch(Exception e){display="Error";op=0;fresh=true;error=true;}
    }
    void draw(Graphics g,int w,int h,boolean focus){g.setColor(0xdedbd4);g.fillRect(0,0,w,h);int top=Theme.LH+7;g.setColor(0x303a2b);g.fillRect(3,3,w-6,top-5);Theme.text(g,display,6,5,0xe1eccc,w-12);int bw=Math.max(1,w/4),bh=Math.max(1,(h-top)/4);
        for(int i=0;i<16;i++){int x=i%4*bw,y=top+i/4*bh;Theme.grad(g,x+1,y+1,bw-2,bh-2,0xf7f5ef,0xbcb8b0);Theme.center(g,KEYS[i],x+bw/2,y+Math.max(0,(bh-Theme.FONT.getHeight())/2),Theme.INK);}}
    void click(int x,int y,int w,int h,boolean twice){int top=Theme.LH+7;if(y<top)return;int i=Theme.limit((y-top)/Math.max(1,(h-top)/4),0,3)*4+Theme.limit(x/Math.max(1,w/4),0,3);press(KEYS[i]);}
    void input(int k,int a,long now){if(k>=Canvas.KEY_NUM0&&k<=Canvas.KEY_NUM9)press(String.valueOf((char)k));else if(k==Canvas.KEY_POUND||a==Canvas.FIRE)press("=");else if(k==Canvas.KEY_STAR){char c="+-*/".charAt(cycle++%4);press(String.valueOf(c));desktop.message("Operator: "+c);}else if(k==-6||k==-8||k==8||k==127)press("C");else if(a==Canvas.UP)press("+");else if(a==Canvas.DOWN)press("-");else if(a==Canvas.LEFT)press("*");else if(a==Canvas.RIGHT)press("/");}
}
