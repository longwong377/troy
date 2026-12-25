#!/bin/bash
# runs the war tests in four parts, each by the names it takes
cd /home/user/troy; mapfile -t N < <(grep -oE "test\('[^']+'" tests/war.test.ts | sed "s/test('//;s/'$//"); S=/tmp/kleos
for k in 0 1 2; do ( a=(); for ((i=k;i<${#N[@]};i+=3)); do a+=(--test-name-pattern "${N[$i]}"); done; node --test "${a[@]}" tests/war.test.ts > $S/w$k.log 2>&1 ) & done; wait; grep -hE "^\s*(not )?ok .*" $S/w?.log | grep -v SKIP | sort -u; grep -h "^# fail" $S/w?.log
