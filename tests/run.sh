#!/bin/sh
# Builds the app, then runs the browser checks side by side.
cd "$(dirname "$0")/.." && node build.mjs || exit 1
o=$(mktemp -d); fail=0
P=8131 node tests/flows.cjs >$o/1 2>&1 & a=$!
P=8132 H=0 node tests/topics.cjs >$o/2 2>&1 & b=$!
P=8133 H=1 node tests/topics.cjs >$o/3 2>&1 & c=$!
P=8134 node tests/offline.cjs >$o/4 2>&1 & d=$!
for p in $a $b $c $d; do wait $p || fail=1; done
cat $o/*; grep -q FAIL $o/* && fail=1; exit $fail
