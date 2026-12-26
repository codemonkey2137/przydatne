import javax.microedition.lcdui.Graphics;
import java.util.Random;
final class MineApp extends App {
    final byte[] board=new byte[64];final byte[] state=new byte[64];final int[] queue=new int[64];final Random random=new Random();boolean seeded,lost,won;int open;
    MineApp(Desktop d){super(d,"Mines");reset();}
    void reset(){for(int i=0;i<64;i++){board[i]=0;state[i]=0;}seeded=lost=won=false;open=0;}
    void seed(int safe){int n=0;while(n<10){int p=(random.nextInt()&0x7fffffff)%64;if(p!=safe&&board[p]!=9){board[p]=9;n++;}}for(int p=0;p<64;p++){if(board[p]==9)continue;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int x=p%8+dx,y=p/8+dy;if(x>=0&&x<8&&y>=0&&y<8&&board[y*8+x]==9)board[p]++;}}seeded=true;}
    int size(int w,int h){return Math.max(1,Math.min(w/8,(h-Theme.LH)/8));}
    void draw(Graphics g,int w,int h,boolean f){g.setColor(0xdedbd3);g.fillRect(0,0,w,h);Theme.text(g,lost?"BOOM! Click top to reset":won?"You win! Click to reset":"Mines: 10   New",3,1,Theme.INK,w-6);int s=size(w,h),ox=(w-s*8)/2;for(int p=0;p<64;p++){int x=ox+p%8*s,y=Theme.LH+p/8*s;g.setColor(state[p]==1?0xddd8cf:0x9d9790);g.fillRect(x,y,s-1,s-1);if(state[p]==0){g.setColor(0xf0ede5);g.drawLine(x,y,x+s-2,y);g.drawLine(x,y,x,y+s-2);}if((lost||state[p]==1)&&board[p]==9){g.setColor(0x3f2423);g.fillArc(x+s/4,y+s/4,Math.max(2,s/2),Math.max(2,s/2),0,360);}else if(state[p]==1&&board[p]>0)Theme.center(g,""+board[p],x+s/2,y,0x233d79);}}
    void click(int x,int y,int w,int h,boolean twice){if(y<Theme.LH){reset();return;}if(lost||won)return;int s=size(w,h),ox=(w-s*8)/2;if(x<ox||x>=ox+8*s||y>=Theme.LH+8*s)return;int p=(y-Theme.LH)/s*8+(x-ox)/s;if(state[p]!=0)return;if(!seeded)seed(p);if(board[p]==9){lost=true;return;}int head=0,tail=0;queue[tail++]=p;state[p]=1;open++;while(head<tail){int q=queue[head++];if(board[q]!=0)continue;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int a=q%8+dx,b=q/8+dy;if(a>=0&&a<8&&b>=0&&b<8){int i=b*8+a;if(state[i]==0&&board[i]!=9){state[i]=1;open++;queue[tail++]=i;}}}}won=open==54;}
}
