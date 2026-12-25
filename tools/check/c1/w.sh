# every arm at Hero: good / on the beat / always held; four at a time
cd /tmp/kleos/c1; rm -f w_*.txt
for a in xiphos+aspis rapier+- dagger+- dory+aspis enchos+- pike+- labrys club+aspis maul falx sagaris+pelta khopesh+aspis kopis+aspis longsword+aspis; do echo $a; done | xargs -P 4 -I{} bash -c 'timeout 200 node x.ts argive trojan 1 3 good,beatbot,heavy 8 {} 2>/dev/null > w_{}.txt'
cat w_*.txt | sed 's/ argive(/ (/; s/ v 1 trojan @hero//' | cut -c1-120; echo done
