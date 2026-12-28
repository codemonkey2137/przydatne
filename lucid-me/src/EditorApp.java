import javax.microedition.lcdui.*;
final class EditorApp extends App {
    final TextInput input=new TextInput();final String path;int scroll;boolean dirty;String status="";
    EditorApp(Desktop d,String p){super(d,"gedit");path=p;String s=d.fs.read(p);input.set(s==null?"":s);}
    boolean wantsInput(){return true;}
    int cols(int w){return Math.max(1,(w-5)/Math.max(1,Theme.MONO.charWidth('M')));}
    int startY(){return Theme.LH*2+2;}
    void tick(long t){input.tick(t);}
    int index(int row,int col,int columns){int line=0,cc=0;for(int i=0;i<input.data.length();i++){if(line==row&&cc>=col)return i;char ch=input.data.charAt(i);if(ch=='\n'){if(line==row)return i;line++;cc=0;}else if(++cc>=columns){line++;cc=0;}}return input.data.length();}
    int rowOf(int pos,int c){int r=0,k=0;for(int i=0;i<pos;i++){if(input.data.charAt(i)=='\n'||++k>=c){r++;k=0;}}return r;}
    void reveal(int w,int h){int r=rowOf(input.caret,cols(w)),rows=Math.max(1,(h-startY()-Theme.LH)/Theme.LH);if(r<scroll)scroll=r;else if(r>=scroll+rows)scroll=r-rows+1;}
    void draw(Graphics g,int w,int h,boolean focus){
        g.setColor(0xffffff);g.fillRect(0,0,w,h);Theme.grad(g,0,0,w,Theme.LH+2,0xe6e1d9,0xcfc9c0);Theme.text(g,"File  Edit  Save",3,1,Theme.INK,w-6);Theme.text(g,path.substring(path.lastIndexOf('/')+1)+(dirty?" *":""),3,Theme.LH+2,Theme.INK,w-6);
        int c=cols(w),cw=Math.max(1,Theme.MONO.charWidth('M')),r=0,k=0;g.setFont(Theme.MONO);
        int lo=input.anchor<0?-1:Math.min(input.anchor,input.caret),hi=Math.max(input.anchor,input.caret);
        for(int i=0;i<=input.data.length();i++){int x=3+k*cw,y=startY()+(r-scroll)*Theme.LH;
            if(y>=startY()&&y<h-Theme.LH){if(i>=lo&&lo>=0&&i<hi){g.setColor(0xd3a4ba);g.fillRect(x,y,cw,Theme.LH);}if(i==input.caret&&focus&&desktop.now/400%2==0){g.setColor(0x333333);g.drawLine(x,y,x,y+Theme.LH-1);}if(i<input.data.length()&&input.data.charAt(i)!='\n'){g.setColor(0x292929);g.drawChar(input.data.charAt(i),x,y,Graphics.TOP|Graphics.LEFT);}}
            if(i==input.data.length())break;if(input.data.charAt(i)=='\n'||++k>=c){r++;k=0;}
        }
        g.setColor(0xe0ded8);g.fillRect(0,h-Theme.LH,w,Theme.LH);Theme.text(g,status.length()>0?status:"# Save  * Newline",2,h-Theme.LH,Theme.INK,w-4);
    }
    void click(int x,int y,int w,int h,boolean twice){if(y<Theme.LH+2){if(x>w/2)save();return;}if(y<startY()||y>=h-Theme.LH)return;input.select(index(scroll+(y-startY())/Theme.LH,Math.max(0,(x-3)/Math.max(1,Theme.MONO.charWidth('M'))),cols(w)),false);}
    void drag(int x,int y,int w,int h){input.select(index(Math.max(0,scroll+(y-startY())/Theme.LH),Math.max(0,(x-3)/Math.max(1,Theme.MONO.charWidth('M'))),cols(w)),true);}
    void save(){if(desktop.fs.save(path,input.value())){dirty=false;status="Saved";}else status=desktop.fs.status;}
    void close(){if(dirty){save();if(dirty)desktop.message(status);}}
    void input(int k,int a,long now){
        if(k==Canvas.KEY_POUND){input.commit();save();return;}if(k>=Canvas.KEY_NUM0&&k<=Canvas.KEY_NUM9){input.digit(k-Canvas.KEY_NUM0,now);dirty=true;}
        else if(k==Canvas.KEY_STAR){input.put('\n');dirty=true;}else if(k==-6||k==-8||k==8||k==127){input.back();dirty=true;}else if(a==Canvas.LEFT)input.select(input.caret-1,false);else if(a==Canvas.RIGHT)input.select(input.caret+1,false);else if(a==Canvas.UP||a==Canvas.DOWN){int c=cols(desktop.active.w-2);input.select(input.caret+(a==Canvas.UP?-c:c),false);}else if(a==Canvas.FIRE)input.commit();
        if(desktop.active!=null)reveal(desktop.active.w-2,desktop.active.h-desktop.bar-1);
    }
}
