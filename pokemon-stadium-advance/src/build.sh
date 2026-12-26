#!/bin/sh
set -eu
cd "$(dirname "$0")"
clang --target=arm-none-eabi -mcpu=arm7tdmi -marm -O2 -fno-inline-functions -ffreestanding -fno-builtin -fno-unwind-tables -fno-asynchronous-unwind-tables -fdata-sections -ffunction-sections -c game.c -o game.o
clang --target=arm-none-eabi -mcpu=arm7tdmi -marm -c start.s -o start.o
ld.lld -T gba.ld --gc-sections start.o game.o -o game.elf
llvm-objcopy -O binary game.elf "${1:-Pokemon_Stadium_Advance_PL_1.1.gba}"
python3 header.py "${1:-Pokemon_Stadium_Advance_PL_1.1.gba}"
