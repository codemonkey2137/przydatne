typedef unsigned char u8;typedef unsigned short u16;typedef unsigned int u32;
#include "font.h"
#define RGB(r,g,b) ((r)|((g)<<5)|((b)<<10))
#define WHITE RGB(30,31,31)
#define DARK RGB(3,6,12)
#define PANEL RGB(5,11,18)
#define LINE RGB(11,20,25)
#define GOLD RGB(31,26,10)
#define GREEN RGB(9,27,15)
#define RED RGB(31,8,8)
#define MUTED RGB(18,23,26)
#define CYAN RGB(13,28,30)
#define A 1
#define B 2
#define SELECT 4
#define START 8
#define RIGHT 16
#define LEFT 32
#define UP 64
#define DOWN 128
#define R 256
#define L 512
#ifdef HOST
#include <stdio.h>
#include <assert.h>
static u16 fb[240*160];
#else
static u16 * const fb=(u16*)0x02000000;
#define REG16(x) (*(volatile u16*)(x))
#define REG32(x) (*(volatile u32*)(x))
#endif
static int mini(int a,int b){return a<b?a:b;}
static int maxi(int a,int b){return a>b?a:b;}
static void rect(int x,int y,int w,int h,u16 c){int a=maxi(x,0),b=maxi(y,0),z=mini(x+w,240),t=mini(y+h,160);for(int j=b;j<t;j++){u16*d=fb+j*240+a;int n=z-a;if(n<=0)continue;if(a&1){*d++=c;n--;}u32 v=(u32)c|((u32)c<<16);while(n>=2){*(u32*)d=v;d+=2;n-=2;}if(n)*d=c;}}
static void box(int x,int y,int w,int h,u16 c){rect(x,y,w,h,LINE);rect(x+1,y+1,w-2,h-2,c);}
static void glyph(int x,int y,char ch,u16 c,int scale){if(ch<32||ch>127)return;const u8 *g=font[ch-32];for(int j=0;j<9;j++)for(int i=0;i<5;i++)if(g[j]&(16>>i))rect(x+i*scale,y+j*scale,scale,scale,c);}
static void txt(int x,int y,const char*s,u16 c,int scale){for(;*s;s++,x+=6*scale)glyph(x,y,*s,c,scale);}
static int len(const char*s){int n=0;while(*s++)n++;return n;}
static void center(int x,int y,int w,const char*s,u16 c,int sc){txt(x+(w-len(s)*6*sc)/2,y,s,c,sc);}
static void num(int x,int y,int v,u16 c){char s[5];int n=0;if(v<0)v=0;do{s[n++]=(char)('0'+v%10);v/=10;}while(v&&n<4);for(int i=n-1;i>=0;i--)glyph(x+(n-1-i)*6,y,s[i],c,1);}
static void number3(int x,int y,int v,u16 c){if(v<0)v=0;glyph(x,y,'0'+(v/100)%10,c,1);glyph(x+6,y,'0'+(v/10)%10,c,1);glyph(x+12,y,'0'+v%10,c,1);}
#include "mesh3d.h"
static void back(void){arena3();}
static void sprite(int id,int x,int y,int w,int h,int flip){model3(id,x,y,w,h,flip,angle3d,anim3d);}
static void shadow(int x,int y,int w){for(int j=-4;j<=4;j++){int d=(j<0?-j:j);rect(x+d*2,y+j,w-d*4,1,RGB(6,15,17));}}
static void copy(char*d,const char*s){while((*d++=*s++));}
static void cat(char*d,const char*s){while(*d)d++;copy(d,s);}
static void addnum(char*d,int n){char s[5];int k=0;do{s[k++]='0'+n%10;n/=10;}while(n&&k<4);while(*d)d++;while(k)*d++=s[--k];*d=0;}
static u32 rng;static int random(int n){rng=rng*1664525u+1013904223u;return (int)((rng>>16)%n);}
enum{NORMAL,FIRE,WATER,GRASS,ELECTRIC,GHOST,ROCK,GROUND,ICE,PSYCHIC,POISON,FLYING};
enum{NONE,BURN,PARA,VENOM,SLEEP};
enum{DMG,HEAL,DEFEND,ST_SLEEP,ST_PARA,ST_POISON,ST_BURN};
static const char* const types[]={"ZWYKLy","OGIEn","WODA","TRAWA","PRaD","DUCH","KAMIEn","ZIEMIA","LoD","PSYCH." ,"TRUCIZNA","LOT"};
static const u16 typec[]={RGB(20,21,21),RGB(31,12,5),RGB(9,20,31),RGB(10,27,10),GOLD,RGB(23,14,30),RGB(23,19,12),RGB(25,17,8),RGB(16,28,30),RGB(31,13,22),RGB(25,11,26),RGB(19,23,31)};
static const char* const status[]={"OK","OPARZ.","PARAL.","TRUC.","SEN"};
typedef struct{const char*name;u8 type,power,acc,pp,effect,chance;} Move;
static const Move moves[]={
 {"PIORUN",ELECTRIC,90,90,15,ST_PARA,10},{"SZYBKI ATAK",NORMAL,40,100,30,DMG,0},{"FALA GROMU",ELECTRIC,0,95,20,ST_PARA,100},{"MOCNY CIOS",NORMAL,75,95,15,DMG,0},
 {"MIOTACZ OGNIA",FIRE,90,100,15,ST_BURN,10},{"SKRZYDlO",FLYING,60,100,35,DMG,0},{"OGNISTY WIATR",FIRE,45,95,20,ST_BURN,30},{"REGENERACJA",NORMAL,0,100,5,HEAL,100},
 {"HYDROPOMPA",WATER,120,80,5,DMG,0},{"SURFOWANIE",WATER,95,100,15,DMG,0},{"LODOWY PROMIEn",ICE,95,100,10,DMG,0},{"OBRONA",NORMAL,0,100,15,DEFEND,100},
 {"OSTRY LISc",GRASS,55,95,25,DMG,0},{"PROMIEn SlOnCA",GRASS,120,85,10,DMG,0},{"USYPIANIE",GRASS,0,75,15,ST_SLEEP,100},{"TRUJaCY PYl",POISON,0,75,20,ST_POISON,100},
 {"KULA CIENIA",GHOST,80,100,15,DMG,0},{"PSYCHOKINEZA",PSYCHIC,90,100,10,DMG,0},{"HIPNOZA",PSYCHIC,0,60,20,ST_SLEEP,100},{"JAD",POISON,65,90,15,ST_POISON,30},
 {"TRZeSIENIE",GROUND,100,100,10,DMG,0},{"OSUWISKO",ROCK,75,90,10,DMG,0},{"TWARDNIENIE",ROCK,0,100,20,DEFEND,100},{"TARAN",NORMAL,70,95,15,DMG,0},
 {"WALKA",NORMAL,50,100,1,DMG,0}};
typedef struct{const char*name;u8 type,t2;u16 hp,atk,def,sp,sd,speed;u8 m[4];} Species;
#define NO_TYPE 255
static const Species species[]={
 {"PIKACHU",ELECTRIC,NO_TYPE,110,75,50,85,70,115,{0,1,2,3}},
 {"CHARIZARD",FIRE,FLYING,148,104,98,129,105,120,{4,5,6,7}},
 {"BLASTOISE",WATER,NO_TYPE,149,103,120,105,125,98,{8,9,10,11}},
 {"VENUSAUR",GRASS,POISON,150,102,103,120,120,100,{12,13,14,15}},
 {"GENGAR",GHOST,POISON,130,85,80,150,95,130,{16,17,18,19}},
 {"ONIX",ROCK,GROUND,110,65,180,50,65,90,{20,21,22,23}}};
typedef struct{u8 id,status,sleep,guard,pp[4];u16 hp;} Fighter;
static Fighter party[3],enemy[3];static u8 picked[3];
static int count,pa,ea,roundno,screen,cursor,sub,sel,returnSub,forced,frame,clockf,phase,delay,pMove,eMove,first,second,hitSide,fxType,fxTime,sound,hard,score,wins;
static char message[64];
enum{TITLE,TEAM,BATTLE,RESULT,HELP,OPTIONS};
enum{COMMAND,MOVES,SWITCH,ANIM,PAUSE,INFO};
static const char* const stages[]={"PUCHAR BRaZU","PUCHAR SREBRA","PUCHAR ZlOTA"};
static void say(const char*s){copy(message,s);}
static Fighter* fighter(int side){return side?&enemy[ea]:&party[pa];}
static const Species* spec(Fighter*f){return &species[f->id];}
static int alive(Fighter*p){int n=0;for(int i=0;i<3;i++)if(p[i].hp)n++;return n;}
static int nextalive(Fighter*p){for(int i=0;i<3;i++)if(p[i].hp)return i;return -1;}
static void initfighter(Fighter*f,int id){f->id=id;f->hp=species[id].hp;f->status=0;f->sleep=0;f->guard=0;for(int i=0;i<4;i++)f->pp[i]=moves[species[id].m[i]].pp;}
static int effect1(int a,int d){if(d==NO_TYPE)return 4;switch(a){
case NORMAL:return d==GHOST?0:d==ROCK?2:4;
case FIRE:return d==GRASS||d==ICE?8:d==FIRE||d==WATER||d==ROCK?2:4;
case WATER:return d==FIRE||d==ROCK||d==GROUND?8:d==WATER||d==GRASS?2:4;
case GRASS:return d==WATER||d==ROCK||d==GROUND?8:d==FIRE||d==GRASS||d==POISON||d==FLYING?2:4;
case ELECTRIC:return d==GROUND?0:d==WATER||d==FLYING?8:d==GRASS||d==ELECTRIC?2:4;
case GHOST:return d==NORMAL?0:d==GHOST||d==PSYCHIC?8:4;
case ROCK:return d==FIRE||d==ICE||d==FLYING?8:d==GROUND?2:4;
case GROUND:return d==FLYING?0:d==FIRE||d==ELECTRIC||d==ROCK||d==POISON?8:d==GRASS?2:4;
case ICE:return d==GRASS||d==GROUND||d==FLYING?8:d==WATER||d==ICE||d==FIRE?2:4;
case PSYCHIC:return d==POISON?8:d==PSYCHIC?2:4;
case POISON:return d==GRASS?8:d==POISON||d==GROUND||d==ROCK||d==GHOST?2:4;
case FLYING:return d==GRASS?8:d==ROCK||d==ELECTRIC?2:4;
}return 4;}
static int effectiveness(int type,const Species*d){return effect1(type,d->type)*effect1(type,d->t2)/4;}
static int special(int t){return t==FIRE||t==WATER||t==GRASS||t==ELECTRIC||t==ICE||t==PSYCHIC;}
static int damage(Fighter*a,Fighter*d,const Move*m,int varied){const Species*as=spec(a),*ds=spec(d);int atk=special(m->type)?as->sp:as->atk,def=special(m->type)?ds->sd:ds->def;if(a->status==BURN&&!special(m->type))atk/=2;def+=d->guard*def/3;int n=((22*m->power*atk)/maxi(1,def))/50+2;if(m->type==as->type||m->type==as->t2)n=n*3/2;int e=effectiveness(m->type,ds);n=n*e/4;if(varied)n=n*(85+random(16))/100;return e?maxi(1,n):0;}
static void hurt(Fighter*f,int n){f->hp=(u16)maxi(0,(int)f->hp-n);}
static void heal(Fighter*f,int n){f->hp=(u16)mini(spec(f)->hp,f->hp+n);}
static void beep(int high){if(!sound)return;
#ifndef HOST
 REG16(0x04000084)=0x80;REG16(0x04000080)=0x1177;REG16(0x04000082)=2;REG16(0x04000060)=0;REG16(0x04000062)=0x8380;REG16(0x04000064)=0x8000|(high?1760:1480);
#else
 (void)high;
#endif
}
static void chooseenemy(void){int e[3][3]={{5,0,3},{2,4,1},{4,3,2}};for(int i=0;i<3;i++)initfighter(&enemy[i],e[roundno][i]);}
static void newround(void){for(int i=0;i<3;i++)initfighter(&party[i],picked[i]);chooseenemy();pa=ea=0;sub=COMMAND;cursor=0;phase=0;forced=0;fxTime=0;screen=BATTLE;say("WYBIERZ POLECENIE!");}
static void newgame(void){screen=TEAM;count=0;cursor=0;roundno=0;wins=0;score=0;}
static int ispick(int id){for(int i=0;i<count;i++)if(picked[i]==id)return i+1;return 0;}
static int speed(Fighter*f){return spec(f)->speed/(f->status==PARA?4:1);}
static int allpp(Fighter*f){for(int i=0;i<4;i++)if(f->pp[i])return 1;return 0;}
static int ai(void){Fighter*a=fighter(1),*d=fighter(0);int best=-1,bs=-999;for(int i=0;i<4;i++){if(!a->pp[i])continue;const Move*m=&moves[spec(a)->m[i]];int q;if(m->power)q=damage(a,d,m,0)*m->acc/100;else if(m->effect==HEAL)q=a->hp*3<spec(a)->hp?45:0;else if(m->effect==DEFEND)q=a->guard<2?8:-10;else q=d->status?0:(m->effect==ST_SLEEP?25:18)*m->acc/100;if(m->power&&q>=d->hp)q+=50;if(!hard)q+=random(25);else q+=random(7);if(q>bs){bs=q;best=i;}}return best<0?4:best;}
static void attack(int side,int slot){Fighter*a=fighter(side),*d=fighter(1-side);if(!a->hp||!d->hp){say("ATAK ANULOWANY.");return;}const Move*m=slot==4?&moves[24]:&moves[spec(a)->m[slot]];copy(message,spec(a)->name);if(a->status==SLEEP){if(a->sleep){a->sleep--;cat(message," sPI!");return;}a->status=NONE;cat(message," BUDZI SIe!");}if(a->status==PARA&&random(4)==0){copy(message,spec(a)->name);cat(message," JEST SPARALIxOWANY!");return;}if(slot<4&&a->pp[slot])a->pp[slot]--;copy(message,spec(a)->name);cat(message," UxYWA ");cat(message,m->name);cat(message,"!");if(random(100)>=m->acc){say("PUDlO! ATAK NIE TRAFIl.");return;}
 if(m->effect==HEAL){heal(a,spec(a)->hp/2);say("ODZYSKANO PUNKTY xYCIA!");fxType=GRASS;hitSide=side;fxTime=20;beep(1);return;}
 if(m->effect==DEFEND){if(a->guard<3)a->guard++;say("OBRONA WZROSlA!");fxType=ROCK;hitSide=side;fxTime=20;return;}
 int e=effectiveness(m->type,spec(d));if((m->power||m->effect==ST_PARA)&&!e){say("BRAK EFEKTU!");return;}
 if(m->power){int n=damage(a,d,m,1);hurt(d,n);cat(message," -");addnum(message,n);if(e>4)cat(message,"!");if(slot==4)hurt(a,maxi(1,n/4));hitSide=1-side;fxType=m->type;fxTime=22;beep(0);}
 if(m->effect>=ST_SLEEP&&d->hp&&d->status==NONE&&random(100)<m->chance){int st=m->effect==ST_SLEEP?SLEEP:m->effect==ST_PARA?PARA:m->effect==ST_POISON?VENOM:BURN;const Species*ds=spec(d);if((st==VENOM&&(ds->type==POISON||ds->t2==POISON))||(st==BURN&&ds->type==FIRE))return;d->status=st;d->sleep=2+random(2);if(!m->power){say(st==SLEEP?"PRZECIWNIK ZASYPIA!":st==PARA?"PARALIx!":st==VENOM?"ZATRUCIE!":"OPARZENIE!");hitSide=1-side;fxType=m->type;fxTime=20;}else{cat(message," ");cat(message,status[st]);}}
}
static void startturn(int m){pMove=m;eMove=ai();int ps=speed(fighter(0)),es=speed(fighter(1));int pq=m<4&&spec(fighter(0))->m[m]==1,eq=eMove<4&&spec(fighter(1))->m[eMove]==1;first=(pq!=eq)?(pq?0:1):(ps==es?random(2):ps>es?0:1);second=1-first;sub=ANIM;phase=0;delay=1;}
static void checkend(void){if(!alive(party)||!alive(enemy)){int won=alive(party)>0;if(won){wins++;score+=100+alive(party)*25;}screen=RESULT;cursor=0;phase=0;beep(won);return;}
 if(!fighter(1)->hp){enemy[ea].guard=0;ea=nextalive(enemy);copy(message,"RYWAL WYSTAWIA ");cat(message,spec(fighter(1))->name);cat(message,"!");}
 else say("WYBIERZ POLECENIE!");
 if(!fighter(0)->hp){forced=1;sub=SWITCH;cursor=nextalive(party);say("WYBIERZ NASTePNEGO!");}else{sub=COMMAND;cursor=0;}phase=0;}
static void residual(int side){Fighter*f=fighter(side);if(f->hp&&(f->status==VENOM||f->status==BURN)){int n=maxi(1,spec(f)->hp/8);hurt(f,n);copy(message,spec(f)->name);cat(message," TRACI ");addnum(message,n);cat(message," HP!");hitSide=side;fxType=f->status==VENOM?POISON:FIRE;fxTime=15;delay=28;}else delay=1;}
static void advance(void){if(sub!=ANIM||screen!=BATTLE)return;if(delay>0){delay--;return;}switch(phase++){case 0:attack(first,first?eMove:pMove);delay=42;break;case 1:if(second>=0&&fighter(0)->hp&&fighter(1)->hp){attack(second,second?eMove:pMove);delay=42;}else delay=1;break;case 2:residual(0);break;case 3:residual(1);break;default:checkend();break;}}
static void switchto(int p){if(p==pa||!party[p].hp)return;party[pa].guard=0;pa=p;if(forced){forced=0;sub=COMMAND;cursor=0;say("WYBIERZ POLECENIE!");}else{copy(message,"NAPRZoD, ");cat(message,spec(fighter(0))->name);cat(message,"!");eMove=ai();first=1;second=-1;sub=ANIM;phase=0;delay=22;}}
static void input(int k){if(!k)return;if(k&L){angle3d=(angle3d+30)&31;return;}if(k&R){angle3d=(angle3d+2)&31;return;}if(k&SELECT){wire3d=!wire3d;return;}beep(1);if(screen==TITLE){if(k&(UP|DOWN))cursor=(cursor+((k&UP)?2:1))%3;if(k&(A|START)){if(cursor==0)newgame();else if(cursor==1){screen=HELP;cursor=0;}else{screen=OPTIONS;cursor=0;}}return;}
 if(screen==HELP){if(k&(A|B|START)){screen=TITLE;cursor=1;}return;}
 if(screen==OPTIONS){if(k&(UP|DOWN))cursor=1-cursor;if(k&(A|LEFT|RIGHT)){if(cursor)sound=!sound;else hard=!hard;}if(k&(B|START)){screen=TITLE;cursor=2;}return;}
 if(screen==TEAM){if(k&LEFT)cursor=(cursor/3)*3+(cursor%3+2)%3;if(k&RIGHT)cursor=(cursor/3)*3+(cursor%3+1)%3;if(k&(UP|DOWN))cursor=(cursor+3)%6;if(k&A){int n=ispick(cursor);if(n){for(int i=n-1;i<count-1;i++)picked[i]=picked[i+1];count--;}else if(count<3)picked[count++]=cursor;}if(k&B){if(count)count--;else{screen=TITLE;cursor=0;}}if((k&START)&&count==3)newround();return;}
 if(screen==RESULT){if(k&(A|START)){if(alive(party)&&roundno<2){roundno++;newround();}else{screen=TITLE;cursor=0;}}if(k&B){screen=TITLE;cursor=0;}return;}
 if(screen!=BATTLE)return;if(sub==ANIM){if(k&A&&delay>3)delay=3;return;}
 if(sub==PAUSE){if(k&(B|START)){sub=returnSub;cursor=sel;return;}if(k&(UP|DOWN))cursor=1-cursor;if(k&A){if(cursor){screen=TITLE;cursor=0;}else{sub=returnSub;cursor=sel;}}return;}
 if((k&START)&&!forced){sel=cursor;returnSub=sub;sub=PAUSE;cursor=0;return;}
 if(sub==COMMAND){if(k&(UP|DOWN))cursor=(cursor+2)%4;if(k&(LEFT|RIGHT))cursor=(cursor^1);if(k&A){if(cursor==0){if(!allpp(fighter(0)))startturn(4);else{sub=MOVES;cursor=0;}}else if(cursor==1){sub=SWITCH;cursor=(pa+1)%3;}else if(cursor==2){sub=INFO;cursor=0;say("STRZAlKI: RUCH  B: POWRoT");}else{sel=cursor;returnSub=COMMAND;sub=PAUSE;cursor=0;}}return;}
 if(sub==INFO){if(k&(UP|RIGHT))cursor=(cursor+1)%4;if(k&(DOWN|LEFT))cursor=(cursor+3)%4;if(k&(A|B)){sub=COMMAND;cursor=2;say("WYBIERZ POLECENIE!");}return;}
 if(sub==MOVES){if(k&(UP|DOWN))cursor=(cursor+2)%4;if(k&(LEFT|RIGHT))cursor^=1;if(k&B){sub=COMMAND;cursor=0;say("WYBIERZ POLECENIE!");}else if(k&A){if(fighter(0)->pp[cursor])startturn(cursor);else say("BRAK PP! WYBIERZ INNY ATAK.");}return;}
 if(sub==SWITCH){if(k&(LEFT|UP))cursor=(cursor+2)%3;if(k&(RIGHT|DOWN))cursor=(cursor+1)%3;if(k&A)switchto(cursor);if((k&B)&&!forced){sub=COMMAND;cursor=1;say("WYBIERZ POLECENIE!");}return;}}
static void hpbar(int x,int y,int w,Fighter*f){int max=spec(f)->hp,fill=(int)f->hp*(w-2)/max;rect(x,y,w,5,DARK);u16 c=f->hp*4<max?RED:f->hp*2<max?GOLD:GREEN;rect(x+1,y+1,fill,3,c);}
static void hud(int x,int y,Fighter*f,int side){box(x,y,105,28,PANEL);txt(x+4,y+2,spec(f)->name,WHITE,1);txt(x+76,y+2,"P50",MUTED,1);hpbar(x+4,y+12,97,f);number3(x+4,y+18,f->hp,WHITE);txt(x+22,y+18,"/",MUTED,1);number3(x+28,y+18,spec(f)->hp,MUTED);if(f->status)txt(x+56,y+18,status[f->status],GOLD,1);else{Fighter*p=side?enemy:party;for(int i=0;i<3;i++){rect(x+73+i*9,y+19,6,6,p[i].hp?GREEN:RGB(10,10,14));rect(x+74+i*9,y+20,4,1,p[i].hp?WHITE:MUTED);}}}
static void title(void){rect(0,0,240,160,RGB(4,9,17));rect(0,0,240,3,GOLD);center(0,9,240,"POKEMON",GOLD,2);center(0,30,240,"STADIUM",WHITE,3);center(0,60,240,"ADVANCE PL 1.1",CYAN,1);sprite(0,7,67,65,60,0);sprite(4,170,67,65,60,1);const char*opt[]={"NOWY TURNIEJ","STEROWANIE","USTAWIENIA"};for(int i=0;i<3;i++){box(73,75+i*17,94,15,cursor==i?RGB(10,22,29):PANEL);center(73,78+i*17,94,opt[i],cursor==i?GOLD:WHITE,1);}center(0,134,240,"3 NA 3  /  6 POKEMONoW",MUTED,1);center(0,146,240,"A: WYBIERZ    START: GRAJ",WHITE,1);}
static void teamview(void){rect(0,0,240,160,DARK);txt(5,2,"WYPOxYCZ DRUxYNe",GOLD,1);txt(196,2,"",WHITE,1);num(207,2,count,WHITE);txt(213,2,"/3",WHITE,1);for(int i=0;i<6;i++){int x=3+(i%3)*79,y=14+(i/3)*61;int p=ispick(i);box(x,y,76,59,i==cursor?RGB(10,20,28):PANEL);if(i==cursor)rect(x+1,y+1,74,2,GOLD);sprite(i,x+13,y+1,49,45,0);center(x,y+44,76,species[i].name,p?GOLD:WHITE,1);rect(x+3,y+55,70,2,typec[species[i].type]);if(p){box(x+3,y+3,13,12,RGB(12,21,11));num(x+7,y+4,p,GOLD);}}const Species*s=&species[cursor];rect(0,137,240,23,PANEL);txt(4,138,types[s->type],typec[s->type],1);txt(75,138,"HP:",MUTED,1);num(93,138,s->hp,WHITE);txt(127,138,"ATAK:",MUTED,1);num(157,138,s->atk,WHITE);center(0,150,240,count==3?"START: WALKA   A: ZMIEn":"A: WYBIERZ  B: COFNIJ",GOLD,1);}
static void msgline(void){rect(0,111,240,13,DARK);rect(0,111,240,1,LINE);char a[40];int i=0;while(message[i]&&i<39){a[i]=message[i];i++;}a[i]=0;txt(3,113,a,WHITE,1);}
static void effectdraw(void){if(!fxTime)return;int cx=hitSide?180:59,cy=hitSide?64:85;u16 c=typec[fxType];for(int i=0;i<9;i++){int x=cx+((i*17+fxTime*3)%55)-27,y=cy+((i*23+fxTime*2)%38)-19;rect(x,y,3,1,c);rect(x+1,y-1,1,3,WHITE);}if(fxType==ELECTRIC){for(int i=0;i<10;i++)rect(cx+(i%2?3:-3),cy-22+i*3,5,3,GOLD);}}
static void battlev(void){back();int bob=(frame/12)%2;shadow(28,108,65);shadow(149,90,61);anim3d=bob*2;if(fighter(0)->hp)sprite(fighter(0)->id,10+(fxTime&&hitSide==0?(fxTime%3-1)*3:0),32-bob,100,78,0);if(fighter(1)->hp)sprite(fighter(1)->id,133+(fxTime&&hitSide==1?(fxTime%3-1)*3:0),31+bob,94,66,1);anim3d=0;effectdraw();hud(3,3,fighter(0),0);hud(132,3,fighter(1),1);msgline();rect(0,124,240,36,PANEL);
 if(sub==COMMAND){const char*o[]={"ATAK","ZMIANA","INFORMACJE","PAUZA"};for(int i=0;i<4;i++){int x=3+(i%2)*118,y=125+(i/2)*17;box(x,y,116,16,cursor==i?RGB(10,22,28):DARK);txt(x+6,y+3,o[i],cursor==i?GOLD:WHITE,1);if(cursor==i)txt(x+101,y+3,">",GOLD,1);}}
 else if(sub==MOVES){Fighter*f=fighter(0);for(int i=0;i<4;i++){const Move*m=&moves[spec(f)->m[i]];int x=2+(i%2)*119,y=125+(i/2)*17;box(x,y,118,16,cursor==i?RGB(10,22,28):DARK);txt(x+3,y+1,m->name,f->pp[i]?(cursor==i?GOLD:WHITE):MUTED,1);rect(x+3,y+12,4,3,typec[m->type]);txt(x+9,y+8,"M",MUTED,1);num(x+15,y+8,m->power,WHITE);txt(x+39,y+8,"C",MUTED,1);num(x+45,y+8,m->acc,WHITE);txt(x+72,y+8,"PP",MUTED,1);num(x+85,y+8,f->pp[i],WHITE);}}
 else if(sub==INFO){Fighter*f=fighter(0);const Move*m=&moves[spec(f)->m[cursor]];box(4,125,232,34,DARK);txt(9,127,m->name,GOLD,1);txt(138,127,types[m->type],typec[m->type],1);txt(9,138,"MOC:",MUTED,1);num(33,138,m->power,WHITE);txt(69,138,"CEL:",MUTED,1);num(93,138,m->acc,WHITE);txt(131,138,"PP:",MUTED,1);num(149,138,f->pp[cursor],WHITE);if(m->power){int e=effectiveness(m->type,spec(fighter(1)));txt(9,149,e==0?"BRAK EFEKTU":e>4?"SUPER SKUTECZNY":e<4?"MAlO SKUTECZNY":"NORMALNY EFEKT",e>4?GREEN:e<4?RED:WHITE,1);}else txt(9,149,m->effect==HEAL?"LECZENIE":m->effect==DEFEND?"OBRONA":"ZMIANA STANU",CYAN,1);txt(210,149,"<>",GOLD,1);}
 else if(sub==SWITCH){for(int i=0;i<3;i++){int x=2+i*79;Fighter*f=&party[i];box(x,126,77,32,cursor==i?RGB(10,22,28):DARK);center(x,128,77,spec(f)->name,f->hp?(cursor==i?GOLD:WHITE):RED,1);hpbar(x+5,139,67,f);txt(x+5,147,i==pa?"AKTYWNY":f->hp?"GOTOWY":"POKONANY",MUTED,1);}}
 else if(sub==ANIM){center(0,129,240,"RUNDA WALKI",GOLD,1);center(0,144,240,"A: PRZYSPIESZ",MUTED,1);}
 else if(sub==PAUSE){box(54,48,132,60,DARK);center(54,51,132,"PAUZA",GOLD,1);center(54,69,132,"WRoc DO WALKI",cursor==0?GOLD:WHITE,1);center(54,86,132,"ZAKOnCZ TURNIEJ",cursor==1?GOLD:WHITE,1);}}
static void resultv(void){back();int won=alive(party)>0;box(13,16,214,129,DARK);center(13,22,214,won?(roundno==2?"MISTRZ ARENY!":"ZWYCIeSTWO!"):"PORAxKA",won?GOLD:RED,2);center(13,46,214,stages[roundno],CYAN,1);txt(35,62,"WYGRANE:",WHITE,1);num(115,62,wins,GOLD);txt(133,62,"/3",MUTED,1);txt(35,76,"PUNKTY:",WHITE,1);num(115,76,score,GOLD);for(int i=0;i<3;i++){sprite(party[i].id,42+i*54,88,42,38,0);}center(13,130,214,won&&roundno<2?"A: NASTePNY PUCHAR":"A: MENU",WHITE,1);}
static void helpv(void){rect(0,0,240,160,DARK);center(0,8,240,"JAK GRAc",GOLD,2);const char*lines[]={"STRZAlKI: RUCH PO MENU","A: WYBoR / ATAK","B: POWRoT / COFNIJ","START: WALKA / PAUZA","WYBIERZ 3 Z 6 POKEMONoW.","WALCZ W TRZECH PUCHARACH.","TYPY WPlYWAJa NA OBRAxENIA.","M: MOC  C: CELNOsc  PP: UxYCIA","L/R: OBRoT MODELI 3D.","SELECT: SIATKA 3D."};for(int i=0;i<10;i++)txt(7,33+i*10,lines[i],WHITE,1);center(0,145,240,"A / B: MENU",GOLD,1);}
static void optionsv(void){rect(0,0,240,160,DARK);center(0,10,240,"USTAWIENIA",GOLD,2);box(12,49,216,22,cursor==0?RGB(10,22,28):PANEL);txt(17,55,"RYWAL:",WHITE,1);txt(91,55,hard?"TRUDNY":"NORMALNY",GOLD,1);box(12,76,216,22,cursor==1?RGB(10,22,28):PANEL);txt(17,82,"DxWIeK:",WHITE,1);txt(91,82,sound?"Wl." :"WYl.",GOLD,1);center(0,134,240,"A: ZMIEn  B: MENU",WHITE,1);}
static void render(void){if(screen==TITLE)title();else if(screen==TEAM)teamview();else if(screen==BATTLE)battlev();else if(screen==RESULT)resultv();else if(screen==HELP)helpv();else optionsv();}
static void init(void){init3d();rng=0x9ea531u;screen=TITLE;cursor=0;sound=1;hard=0;frame=0;clockf=0;}
static void tick(int keys){frame++;rng^=(u32)frame<<8;input(keys);if(screen==BATTLE){if(fxTime>0)fxTime--;advance();}}
#ifndef HOST
static void waitv(void){while(REG16(0x04000006)>=160){}while(REG16(0x04000006)<160){}}
static void present(void){REG32(0x040000D4)=(u32)fb;REG32(0x040000D8)=0x06000000;REG32(0x040000DC)=0x84000000|19200;}
void main(void){REG16(0x04000000)=0x0403;REG16(0x04000208)=0;init();render();waitv();present();int old=0;for(;;){waitv();int k=(~REG16(0x04000130))&1023;int p=k&~old;old=k;tick(p);if(p||(screen==BATTLE&&frame%((sub==ANIM)?6:24)==0)){render();waitv();present();}}}
#else
static void screenshot(const char*path){FILE*f=fopen(path,"wb");fprintf(f,"P6\n240 160\n255\n");for(int i=0;i<240*160;i++){u16 c=fb[i];unsigned char rgb[3]={(c&31)*255/31,((c>>5)&31)*255/31,((c>>10)&31)*255/31};fwrite(rgb,1,3,f);}fclose(f);}
int main(void){init();render();screenshot("title.ppm");input(A);assert(screen==TEAM);input(A);input(RIGHT);input(A);input(RIGHT);input(A);assert(count==3);render();screenshot("team.ppm");input(START);assert(screen==BATTLE);render();screenshot("battle.ppm");input(A);assert(sub==MOVES);render();screenshot("moves.ppm");input(A);assert(sub==ANIM);for(int t=0;t<20000&&screen==BATTLE;t++){if(sub==ANIM){tick(A);continue;}if(sub==SWITCH){input(A);continue;}if(sub==COMMAND){input(A);continue;}if(sub==MOVES){int best=-1,v=-1;for(int i=0;i<4;i++){Fighter*f=fighter(0);if(!f->pp[i])continue;const Move*m=&moves[spec(f)->m[i]];int d=damage(f,fighter(1),m,0);if(d>v){v=d;best=i;}}if(best<0){sub=COMMAND;startturn(4);}else{cursor=best;input(A);}}}assert(screen==RESULT);render();screenshot("result.ppm");printf("Battle completed. Wins: %d, score: %d, player alive: %d, opponent alive: %d\n",wins,score,alive(party),alive(enemy));return 0;}
#endif
