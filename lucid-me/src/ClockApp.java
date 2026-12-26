import javax.microedition.lcdui.Graphics;
import java.util.*;
final class ClockApp extends App {
    final Calendar c=Calendar.getInstance();int offset,days,first,month,year,today;long last;String label="";
    static final String[] MONTH={"January","February","March","April","May","June","July","August","September","October","November","December"};
    static final String[] WEEK={"M","T","W","T","F","S","S"};
    ClockApp(Desktop d){super(d,"Clock");refresh(System.currentTimeMillis());}
    void refresh(long t){c.setTime(new Date(t));today=c.get(Calendar.DAY_OF_MONTH);month=c.get(Calendar.MONTH)+offset;year=c.get(Calendar.YEAR);while(month<0){month+=12;year--;}while(month>11){month-=12;year++;}c.set(Calendar.DAY_OF_MONTH,1);c.set(Calendar.YEAR,year);c.set(Calendar.MONTH,month);first=(c.get(Calendar.DAY_OF_WEEK)+5)%7;days=month==1?(year%4==0&&(year%100!=0||year%400==0)?29:28):(month==3||month==5||month==8||month==10?30:31);label=MONTH[month]+" "+year;last=t;}
    void tick(long t){if(t-last>1000)refresh(t);}
    void draw(Graphics g,int w,int h,boolean f){g.setColor(Theme.PAPER);g.fillRect(0,0,w,h);Theme.center(g,desktop.clock,w/2,1,Theme.INK);int lh=Theme.LH;Theme.text(g,"<",3,lh,Theme.INK,12);Theme.center(g,label,w/2,lh,Theme.INK);Theme.text(g,">",w-12,lh,Theme.INK,12);int cell=Math.max(1,w/7),rh=Math.max(8,Math.min(lh,(h-2*lh)/7));for(int i=0;i<7;i++)Theme.center(g,WEEK[i],i*cell+cell/2,2*lh,Theme.INK);for(int i=1;i<=days;i++){int k=first+i-1,x=k%7*cell,y=2*lh+(1+k/7)*rh;if(i==today&&offset==0){g.setColor(Theme.PURPLE);g.fillRect(x,y,cell,rh);}Theme.center(g,""+i,x+cell/2,y,i==today&&offset==0?0xffffff:Theme.INK);}}
    void click(int x,int y,int w,int h,boolean twice){if(y>=Theme.LH&&y<Theme.LH*2){offset=Theme.limit(offset+(x<w/2?-1:1),-120,120);refresh(System.currentTimeMillis());}}
}
