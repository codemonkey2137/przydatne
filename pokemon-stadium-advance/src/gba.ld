ENTRY(_start)
SECTIONS {
 . = 0x08000000;
 .header : { KEEP(*(.header)) }
 .text : { *(.text.boot) *(.text*) *(.rodata*) . = ALIGN(4); }
 .ARM.exidx : { *(.ARM.exidx*) }
 . = 0x02013000;
 .bss (NOLOAD) : { __bss_start = .; *(.bss*) *(COMMON) . = ALIGN(4); __bss_end = .; }
 /DISCARD/ : { *(.comment*) *(.note*) *(.ARM.attributes*) }
}
