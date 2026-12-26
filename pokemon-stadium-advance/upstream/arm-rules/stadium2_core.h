#ifndef STADIUM2_CORE_H
#define STADIUM2_CORE_H
/* Derived from Pokemon Showdown, data/mods/gen2stadium2/scripts.ts.
 * Copyright (c) 2011-2026 Guangcong Luo and other contributors. MIT.
 * See upstream/battle-reference/LICENSE in the project.
 * This is the numerical kernel, not the event dispatcher or full battle engine.
 */
#include <stdint.h>
enum S2Stat {S2_ATK,S2_DEF,S2_SPA,S2_SPD,S2_SPE};
enum S2Item {S2_NO_ITEM,S2_THICK_CLUB,S2_LIGHT_BALL,S2_METAL_POWDER};
enum S2Weather {S2_CLEAR,S2_RAIN,S2_SUN};
enum S2Type {S2_OTHER,S2_FIRE,S2_WATER,S2_TYPELESS};
typedef struct {
    uint16_t dex,base[5];
    int8_t boost[5];
    uint8_t burn_drop,par_drop,reflect,light_screen,item;
} S2Stats;
typedef struct {
    uint16_t level,power,attack,defense;
    int8_t type_mod;
    uint8_t critical,self_destruct,physical,stab,weather,type,solar_beam,immune,no_variance,roll;
} S2Damage;
static inline int s2_clamp(int x,int a,int b){return x<a?a:x>b?b:x;}
static inline int s2_stat(const S2Stats *p,enum S2Stat stat,int unboosted,int unmodified,int fast){
    static const uint8_t down[]={100,66,50,40,33,28,25};
    int v=p->base[stat],b=s2_clamp(p->boost[stat],-6,6);
    if(!unboosted)v=b>=0?v*(2+b)/2:v*down[-b]/100;
    if(stat==S2_SPE&&p->par_drop)v/=4;
    if(!unmodified&&stat==S2_ATK&&p->burn_drop)v/=2;
    v=s2_clamp(v,1,999);
    if(fast)return v;
    if(!unboosted&&((stat==S2_DEF&&p->reflect)||(stat==S2_SPD&&p->light_screen)))v*=2;
    if(((p->dex==104||p->dex==105)&&p->item==S2_THICK_CLUB&&stat==S2_ATK)||(p->dex==25&&p->item==S2_LIGHT_BALL&&stat==S2_SPA))v*=2;
    else if(p->dex==132&&p->item==S2_METAL_POWDER&&(stat==S2_DEF||stat==S2_SPD))v=v*3/2;
    return v;
}
static inline void s2_after_boost(S2Stats *p,enum S2Stat stat,int delta){
    int old=p->boost[stat];p->boost[stat]=(int8_t)s2_clamp(old+delta,-6,6);
    if(old!=p->boost[stat]){if(stat==S2_ATK)p->burn_drop=0;if(stat==S2_SPE)p->par_drop=0;}
}
static inline int s2_accuracy(int percent,int atk_stage,int def_stage,int ignore_acc,int ignore_evasion,int ignore_positive_evasion,int ohko,int level,int target_level){
    static const uint16_t pos[]={100,133,166,200,233,266,300};
    static const uint8_t neg[]={100,75,60,50,43,36,33};
    if(ohko&&level<target_level)return 0;
    int n=percent*255/100;
    if(ohko)n=s2_clamp(n+(level-target_level)*2,0,255);
    atk_stage=s2_clamp(atk_stage,-6,6);def_stage=s2_clamp(def_stage,-6,6);
    int a=ignore_acc?100:atk_stage>0?pos[atk_stage]:neg[-atk_stage];
    int d=ignore_evasion?100:def_stage>0&&!ignore_positive_evasion?neg[def_stage]:def_stage<0?pos[-def_stage]:100;
    return s2_clamp(n*a*d/10000,1,255);
}
static inline int s2_hit(int accuracy,int random_byte){return accuracy==255||(accuracy>0&&random_byte<accuracy);}
/* Caller resolves critical chance, event modifiers, move callbacks, immunity,
 * and stat selection; modified_damage is the post-ModifyDamage event value
 * when that event was run, or -1 to use the normal arithmetic result. */
static inline int s2_damage(const S2Damage *m,int modified_damage){
    if(m->immune||!m->power)return 0;
    int a=m->attack?m->attack:1,d=m->defense?m->defense:1;
    if(a>=256||d>=256){a=s2_clamp(a,1,999)/4;d=s2_clamp(d,1,999)/4;if(a<1)a=1;if(d<1)d=1;}
    if(m->self_destruct&&m->physical){d/=2;if(d<1)d=1;}
    int x=(int)m->level*2/5+2;x=x*m->power*a/d/50;
    if(m->critical)x*=2;
    if(modified_damage>=0)x=modified_damage;
    x=s2_clamp(x,1,997)+2;
    if((m->type==S2_WATER&&m->weather==S2_RAIN)||(m->type==S2_FIRE&&m->weather==S2_SUN))x=x*3/2;
    else if(((m->type==S2_FIRE||m->solar_beam)&&m->weather==S2_RAIN)||(m->type==S2_WATER&&m->weather==S2_SUN))x/=2;
    if(m->stab&&m->type!=S2_TYPELESS)x+=x/2;
    if(m->type_mod>0){x*=2;if(m->type_mod>=2)x*=2;}
    if(m->type_mod<0){x/=2;if(m->type_mod<=-2)x/=2;}
    if(!m->no_variance&&x>1)x=x*s2_clamp(m->roll,217,255)/255;
    return x<1?1:x;
}
#endif
