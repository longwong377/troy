#!/bin/bash
# runs the war tests one to a process, four at a time, the longest first; about 75 seconds on four cores
cd /home/user/troy; S=/tmp/kleos; mkdir -p $S; rm -f $S/w_*.log; grep -oE "test\\('[^']+'" tests/war.test.ts | sed "s/test('//;s/'$//" > $S/names
slow='no arm is an answer|a kick opens|bronze keeps|a duel between'; { for k in 'no arm is an answer' 'a kick opens' 'bronze keeps' 'a duel between'; do grep -F "$k" $S/names; done; grep -vE "$slow" $S/names; } > $S/order
run() { f=$S/w_$(echo "$1" | tr -c 'a-z\n' _ | cut -c1-40).log; node --test --test-name-pattern "$1" tests/war.test.ts > "$f" 2>&1; }; export -f run; export S
tr '\n' '\0' < $S/order | xargs -0 -P 4 -I{} bash -c 'run "$1"' _ {}; grep -hE "^\s*(not )?ok " $S/w_*.log | grep -v SKIP | sort -u; echo "$(wc -l < $S/names) named, $(grep -hE '^# fail [1-9]' $S/w_*.log | wc -l) failed"
