final class TextInput {
    private static final String[] MAP={" 0",".,!?-_/:'@=+*()1","abc2","def3","ghi4","jkl5","mno6","pqrs7","tuv8","wxyz9"};
    final StringBuffer data=new StringBuffer();
    int caret,anchor=-1,last=-1,cycle;
    long when;
    boolean upper;String cached="";boolean changed=true;
    String value(){if(changed){cached=data.toString();changed=false;}return cached;}
    void set(String s){changed=true;data.setLength(0);data.append(s);caret=data.length();anchor=-1;commit();}
    void commit(){last=-1;}
    void select(int p,boolean extend){commit();if(extend){if(anchor<0)anchor=caret;}else anchor=-1;caret=Theme.limit(p,0,data.length());}
    void eraseSelection(){if(anchor>=0&&anchor!=caret){int lo=Math.min(anchor,caret),hi=Math.max(anchor,caret);changed=true;data.delete(lo,hi);caret=lo;}anchor=-1;}
    void put(char c){commit();eraseSelection();if(data.length()<2048){changed=true;data.insert(caret,c);caret++;}}
    void back(){commit();if(anchor>=0&&anchor!=caret){eraseSelection();return;}if(caret>0){changed=true;data.deleteCharAt(--caret);}anchor=-1;}
    void digit(int n,long now){
        String m=MAP[n];changed=true;
        if(last==n&&now-when<Theme.TAP_MS&&caret>0){cycle=(cycle+1)%m.length();char c=m.charAt(cycle);data.setCharAt(caret-1,upper?Character.toUpperCase(c):c);}
        else {commit();eraseSelection();if(data.length()>=2048)return;cycle=0;char c=m.charAt(0);data.insert(caret++,upper?Character.toUpperCase(c):c);last=n;}
        when=now;
    }
    void tick(long now){if(last>=0&&now-when>=Theme.TAP_MS)commit();}
}
