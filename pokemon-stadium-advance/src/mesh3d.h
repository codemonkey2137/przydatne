typedef struct{signed char x,y,z,rx,ry,rz,tilt;u16 c;} Part;
#define P(...) PP(__VA_ARGS__)
#define PP(x,y,z,a,b,c,t,r,g,h) {x,y,z,a,b,c,t,RGB(r,g,h)}
#define COL_Y 31,26,3
#define COL_O 30,13,3
#define COL_K 3,3,5
#define COL_W 31,30,26
#define COL_B 6,17,29
#define COL_S 22,14,5
#define COL_G 7,22,17
#define COL_V 19,5,24
#define COL_RCK 18,18,16
static const Part pika[]={
P(0,27,4,22,26,17,0,COL_Y),P(0,54,-7,26,22,21,0,COL_Y),P(-16,77,-3,6,22,7,-2,COL_Y),P(16,77,-3,6,22,7,2,COL_Y),P(-22,91,-3,6,9,7,-2,COL_K),P(22,91,-3,6,9,7,2,COL_K),P(-12,57,-25,4,5,3,0,COL_K),P(12,57,-25,4,5,3,0,COL_K),P(-17,46,-24,7,6,3,0,31,5,4),P(17,46,-24,7,6,3,0,31,5,4),P(0,49,-29,3,2,2,0,COL_K),P(-22,29,-5,9,17,9,-3,COL_Y),P(22,29,-5,9,17,9,3,COL_Y),P(-13,6,-6,12,6,14,0,COL_Y),P(13,6,-6,12,6,14,0,COL_Y),P(10,18,24,7,15,5,3,COL_S),P(24,33,26,8,17,5,-3,COL_Y),P(19,53,28,8,15,5,3,COL_Y),P(34,66,29,12,10,5,-4,COL_Y)};
static const Part chari[]={
P(0,31,4,24,29,22,0,COL_O),P(0,28,-14,18,23,9,0,31,24,13),P(0,56,-2,13,20,13,0,COL_O),P(0,73,-9,17,15,17,0,COL_O),P(0,68,-23,16,8,15,0,COL_O),P(-10,77,-23,4,5,3,0,COL_W),P(10,77,-23,4,5,3,0,COL_W),P(-10,77,-25,2,4,2,0,COL_K),P(10,77,-25,2,4,2,0,COL_K),P(-10,87,0,5,12,5,-2,COL_O),P(10,87,0,5,12,5,2,COL_O),P(-22,46,-7,8,18,8,-4,COL_O),P(22,46,-7,8,18,8,4,COL_O),P(-17,12,0,13,14,15,-1,COL_O),P(17,12,0,13,14,15,1,COL_O),P(-17,4,-10,13,5,16,0,31,21,9),P(17,4,-10,13,5,16,0,31,21,9),P(-31,61,17,21,25,4,-5,COL_O),P(31,61,17,21,25,4,5,COL_O),P(-34,61,15,17,20,3,-5,3,19,21),P(34,61,15,17,20,3,5,3,19,21),P(-26,22,26,13,8,18,0,COL_O),P(-39,28,37,8,12,10,-3,COL_O),P(-45,40,44,7,13,7,2,31,5,0),P(-45,40,42,4,8,5,1,31,24,1)};
static const Part blast[]={
P(0,36,9,29,33,26,0,COL_S),P(0,35,17,25,28,21,0,11,8,4),P(0,32,-10,23,28,19,0,29,24,12),P(0,66,-5,23,18,19,0,COL_B),P(0,61,-21,18,9,12,0,COL_B),P(-12,68,-22,5,5,3,0,COL_W),P(12,68,-22,5,5,3,0,COL_W),P(-12,68,-25,2,4,2,0,COL_K),P(12,68,-25,2,4,2,0,COL_K),P(-29,32,-4,12,19,13,-3,COL_B),P(29,32,-4,12,19,13,3,COL_B),P(-16,10,1,15,12,17,0,COL_B),P(16,10,1,15,12,17,0,COL_B),P(-17,7,-12,13,5,10,0,COL_W),P(17,7,-12,13,5,10,0,COL_W),P(-24,62,15,10,12,13,-1,16,18,20),P(24,62,15,10,12,13,1,16,18,20),P(-24,69,7,8,8,21,0,23,24,25),P(24,69,7,8,8,21,0,23,24,25),P(-24,69,-12,6,6,3,0,COL_K),P(24,69,-12,6,6,3,0,COL_K)};
static const Part venu[]={
P(0,24,6,36,24,30,0,COL_G),P(0,29,-25,27,21,22,0,COL_G),P(-19,33,-40,9,6,5,0,COL_G),P(19,33,-40,9,6,5,0,COL_G),P(-13,34,-44,5,4,3,0,31,12,13),P(13,34,-44,5,4,3,0,31,12,13),P(-13,34,-46,2,3,2,0,COL_K),P(13,34,-46,2,3,2,0,COL_K),P(-24,10,-13,15,12,16,0,COL_G),P(24,10,-13,15,12,16,0,COL_G),P(-25,10,22,15,12,16,0,COL_G),P(25,10,22,15,12,16,0,COL_G),P(0,50,12,9,27,9,0,COL_S),P(-26,52,9,30,5,13,-2,5,23,5),P(26,52,9,30,5,13,2,5,23,5),P(0,52,-9,14,5,28,0,4,18,5),P(0,54,30,14,5,23,0,4,18,5),P(-24,75,12,24,7,13,-2,31,8,14),P(24,75,12,24,7,13,2,31,8,14),P(0,76,-9,15,7,24,0,31,11,16),P(0,76,33,15,7,23,0,29,6,14),P(0,79,12,14,11,14,0,31,26,6)};
static const Part geng[]={
P(0,38,3,33,36,24,0,COL_V),P(-22,72,5,10,20,10,-3,COL_V),P(22,72,5,10,20,10,3,COL_V),P(0,76,15,9,14,10,0,COL_V),P(-31,36,-1,14,12,11,-4,COL_V),P(31,36,-1,14,12,11,4,COL_V),P(-19,9,1,14,11,13,0,COL_V),P(19,9,1,14,11,13,0,COL_V),P(-15,51,-19,12,6,5,-2,31,3,5),P(15,51,-19,12,6,5,2,31,3,5),P(-13,51,-23,3,4,2,0,COL_K),P(13,51,-23,3,4,2,0,COL_K),P(0,29,-20,24,12,8,0,COL_K),P(0,31,-25,22,7,5,0,COL_W),P(-12,31,-29,1,6,2,0,COL_K),P(0,31,-31,1,6,2,0,COL_K),P(12,31,-29,1,6,2,0,COL_K)};
static const Part onix[]={
P(-25,9,23,13,10,13,-2,COL_RCK),P(-13,12,17,17,12,16,1,COL_RCK),P(8,15,15,19,15,17,2,COL_RCK),P(28,20,5,19,17,18,2,COL_RCK),P(26,38,-6,18,19,17,-1,COL_RCK),P(16,53,-7,17,19,18,-2,COL_RCK),P(3,70,-7,24,18,20,0,COL_RCK),P(2,65,-21,21,10,15,0,COL_RCK),P(0,86,-4,7,16,7,0,24,24,21),P(-14,73,-23,7,4,3,-1,COL_W),P(14,73,-23,7,4,3,1,COL_W),P(-13,73,-26,2,3,2,0,COL_K),P(13,73,-26,2,3,2,0,COL_K),P(1,63,-34,11,2,2,0,COL_K)};
#undef P
#undef PP
static const Part* const models[]={pika,chari,blast,venu,geng,onix};
static const u8 sizes[]={sizeof pika/sizeof *pika,sizeof chari/sizeof *chari,sizeof blast/sizeof *blast,sizeof venu/sizeof *venu,sizeof geng/sizeof *geng,sizeof onix/sizeof *onix};
static const short sn[32]={0,50,98,142,181,213,237,251,256,251,237,213,181,142,98,50,0,-50,-98,-142,-181,-213,-237,-251,-256,-251,-237,-213,-181,-142,-98,-50};
typedef struct{int x,y,z;} V3;
typedef struct{short x,y,z; } V2;
typedef struct{short a,b,c,d,e,f;u16 color;short next;} Tri;
static Tri ts[1024];static short heads[128];static int nt,cl,cr,ct,cb,angle3d,wire3d,anim3d;
static int rec[512];static int inited3d;
static void init3d(void){if(inited3d)return;for(int i=1;i<512;i++)rec[i]=65536/i;inited3d=1;}
static int abs3(int a){return a<0?-a:a;}
static void span3(int y,int a,int b,u16 c){if(y<ct||y>=cb)return;if(a>b){int t=a;a=b;b=t;}a=maxi(a,cl);b=mini(b,cr-1);if(a>b)return;u16*d=fb+y*240+a;int n=b-a+1;if(a&1){*d++=c;n--;}u32 v=(u32)c|((u32)c<<16);while(n>=2){*(u32*)d=v;d+=2;n-=2;}if(n)*d=c;}
static int slope3(int a,int b,int d){return d?((b-a)*rec[d])>>8:0;}
static void line3(int x,int y,int X,int Y,u16 c){int dx=abs3(X-x),sx=x<X?1:-1,dy=-abs3(Y-y),sy=y<Y?1:-1,e=dx+dy;for(;;){if(x>=cl&&x<cr&&y>=ct&&y<cb)fb[y*240+x]=c;if(x==X&&y==Y)break;int e2=e*2;if(e2>=dy){e+=dy;x+=sx;}if(e2<=dx){e+=dx;y+=sy;}}}
static void raster3(Tri*t){int x=t->a,y=t->b,X=t->c,Y=t->d,U=t->e,V=t->f;u16 c=t->color;if(wire3d){line3(x,y,X,Y,c);line3(X,Y,U,V,c);line3(U,V,x,y,c);return;}
#define SW(a,b) {int q=a;a=b;b=q;}
if(y>Y){SW(y,Y);SW(x,X);}if(Y>V){SW(Y,V);SW(X,U);}if(y>Y){SW(y,Y);SW(x,X);}if(V==y)return;int ls=slope3(x,U,V-y),us=slope3(x,X,Y-y),ds=slope3(X,U,V-Y);int p=x*256,q=p;for(int j=y;j<Y;j++,p+=ls,q+=us)span3(j,p>>8,q>>8,c);q=X*256;for(int j=Y;j<=V;j++,p+=ls,q+=ds)span3(j,p>>8,q>>8,c);
#undef SW
}
static V3 rotate3(int x,int y,int z,int yaw){int s=sn[yaw&31],c=sn[(yaw+8)&31];int a=(x*c+z*s)>>8,b=(z*c-x*s)>>8;V3 p={a,(y*247+b*66)>>8,(b*247-y*66)>>8};return p;}
static V2 proj3(V3 p,int cx,int cy,int f){int z=270+p.z;int r=rec[maxi(1,mini(511,z))];V2 v={cx+((p.x*f*r)>>16),cy-((p.y*f*r)>>16),z};return v;}
static u16 shade3(u16 c,int k){return RGB(((c&31)*k)>>5,(((c>>5)&31)*k)>>5,(((c>>10)&31)*k)>>5);}
static void face3(V2*a,V3*b,int i,int j,int k,u16 c){V2 p=a[i],q=a[j],r=a[k];int area=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);if(area<=0||nt>=1024)return;V3 u={b[j].x-b[i].x,b[j].y-b[i].y,b[j].z-b[i].z},v={b[k].x-b[i].x,b[k].y-b[i].y,b[k].z-b[i].z};int nx=u.y*v.z-u.z*v.y,ny=u.z*v.x-u.x*v.z,nz=u.x*v.y-u.y*v.x;int norm=maxi(abs3(nx),maxi(abs3(ny),abs3(nz)));int lum=norm?22+(-nx+ny-nz)*7/(norm*2):22;lum=maxi(9,mini(32,lum));int d=maxi(0,mini(127,(p.z+q.z+r.z-480)>>3));Tri*t=&ts[nt];*t=(Tri){p.x,p.y,q.x,q.y,r.x,r.y,shade3(c,lum),heads[d]};heads[d]=nt++;}
static void meshpart(const Part*p,int cx,int cy,int f,int yaw,int wob,int id){V3 b[18];V2 a[18];int st=sn[p->tilt&31],co=sn[(p->tilt+8)&31];for(int i=0;i<18;i++){int x=0,y=0,z=0;if(i==16)y=p->ry;else if(i==17)y=-p->ry;else{int ring=i>>3,t=(i&7)*4;int r=id==5?224:222;x=(p->rx*sn[(t+8)&31]*r)>>16;z=(p->rz*sn[t]*r)>>16;y=ring?-p->ry/2:p->ry/2;}int xx=(x*co-y*st)>>8,yy=(x*st+y*co)>>8;b[i]=rotate3(xx+p->x,yy+p->y+wob,z+p->z,yaw);a[i]=proj3(b[i],cx,cy,f);}
for(int i=0;i<8;i++){int j=(i+1)&7;face3(a,b,16,j,i,p->c);face3(a,b,i,j,j+8,p->c);face3(a,b,i,j+8,i+8,p->c);face3(a,b,17,i+8,j+8,p->c);}}
static void model3(int id,int x,int y,int w,int h,int flip,int orbit,int wob){init3d();cl=maxi(0,x);ct=maxi(0,y);cr=mini(240,x+w);cb=mini(160,y+h);nt=0;for(int i=0;i<128;i++)heads[i]=-1;int f=mini(h*225/100,w*250/108);int yaw=(flip?4:-4)+orbit;for(int i=0;i<sizes[id];i++)meshpart(&models[id][i],x+w/2,y+h-5,f,yaw,wob,id);for(int d=127;d>=0;d--)for(int k=heads[d];k>=0;k=ts[k].next)raster3(&ts[k]);}
static void arena3(void){for(int y=0;y<160;y++){int q=y<55?y:55;rect(0,y,240,1,y<55?RGB(4+q/12,7+q/8,14+q/5):RGB(6+(y-55)/15,13+(y-55)/13,17+(y-55)/10));}cl=0;cr=240;ct=0;cb=160;for(int i=-5;i<=5;i++)line3(120+i*17,51,120+i*64,159,RGB(12,22,23));for(int i=0;i<8;i++){int y=54+i*i*2;line3(0,y,239,y,RGB(12,22,23));}for(int side=0;side<2;side++){int x=side?177:62,y=side?93:108,r=side?42:49;for(int j=-11;j<=11;j++){int span=r*(121-j*j)/121;span3(y+j,x-span,x+span,RGB(10,19,20));}for(int i=0;i<32;i++){int j=(i+1)&31;line3(x+(r*sn[(i+8)&31]>>8),y+(11*sn[i]>>8),x+(r*sn[(j+8)&31]>>8),y+(11*sn[j]>>8),RGB(20,29,28));}}}
