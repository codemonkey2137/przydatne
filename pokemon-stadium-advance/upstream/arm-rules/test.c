#include <assert.h>
#include <stdio.h>
#include "stadium2_core.h"
int main(void){
    S2Stats p={.dex=25,.base={100,100,100,100,100},.item=S2_LIGHT_BALL};
    assert(s2_stat(&p,S2_SPA,0,0,0)==200);
    p.boost[S2_ATK]=-1; assert(s2_stat(&p,S2_ATK,0,0,0)==66);
    p.burn_drop=1;assert(s2_stat(&p,S2_ATK,0,0,0)==33);
    s2_after_boost(&p,S2_ATK,1);assert(!p.burn_drop&&s2_stat(&p,S2_ATK,0,0,0)==100);
    p.par_drop=1;assert(s2_stat(&p,S2_SPE,0,0,0)==25);
    s2_after_boost(&p,S2_SPE,1);assert(!p.par_drop&&s2_stat(&p,S2_SPE,0,0,0)==150);
    assert(s2_accuracy(100,0,0,0,0,0,0,50,50)==255);
    assert(s2_hit(255,255));assert(!s2_hit(254,254));assert(s2_hit(254,253));
    assert(s2_accuracy(30,0,0,0,0,0,1,49,50)==0);
    S2Damage m={.level=50,.power=95,.attack=100,.defense=100,.stab=1,.type=S2_WATER,.roll=255};
    assert(s2_damage(&m,-1)==64);m.critical=1;assert(s2_damage(&m,-1)==126);
    m.critical=0;m.weather=S2_RAIN;assert(s2_damage(&m,-1)==96);
    m.weather=S2_CLEAR;m.type_mod=1;assert(s2_damage(&m,-1)==128);
    m.type_mod=0;m.roll=217;assert(s2_damage(&m,-1)==54);
    m.immune=1;assert(s2_damage(&m,-1)==0);
    puts("Stadium 2 numeric kernel: 15 assertions passed");return 0;
}
