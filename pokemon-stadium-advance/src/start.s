.syntax unified
.cpu arm7tdmi
.arm
.section .header,"ax",%progbits
.global _start
_start:
 b boot
 .space 188
.section .text.boot,"ax",%progbits
.global boot
boot:
 msr cpsr_c, #0xDF
 ldr sp, =0x03007F00
 ldr r0, =__bss_start
 ldr r1, =__bss_end
 mov r2, #0
1:
 cmp r0,r1
 strlo r2,[r0],#4
 blo 1b
 bl main
2: b 2b
.global __aeabi_uidiv
.global __aeabi_uidivmod
__aeabi_uidiv:
__aeabi_uidivmod:
 cmp r1,#0
 moveq r0,#0
 bxeq lr
 mov r2,#0
 mov r3,#1
3: cmp r1,r0,lsr #1
 movls r1,r1,lsl #1
 movls r3,r3,lsl #1
 bls 3b
4: cmp r0,r1
 subcs r0,r0,r1
 orrcs r2,r2,r3
 movs r3,r3,lsr #1
 mov r1,r1,lsr #1
 bne 4b
 mov r1,r0
 mov r0,r2
 bx lr
.global __aeabi_idiv
.global __aeabi_idivmod
__aeabi_idiv:
__aeabi_idivmod:
 stmfd sp!,{r4,r5,lr}
 eor r4,r0,r1
 mov r5,r0
 cmp r0,#0
 rsbmi r0,r0,#0
 cmp r1,#0
 rsbmi r1,r1,#0
 bl __aeabi_uidivmod
 cmp r4,#0
 rsbmi r0,r0,#0
 cmp r5,#0
 rsbmi r1,r1,#0
 ldmfd sp!,{r4,r5,lr}
 bx lr
