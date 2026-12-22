# bash conv.sh id id ..   (at most 4 at once): full conversion, trial file
cd /d/Projects/_shibuya
one(){ id=$1; timeout 400 node tools/fleetfull.mjs $id > tmp/log/full_$id.txt 2>&1 && NOPICS=1 OUT=D:/Projects/_shibuya/cars/trial/ node tools/fleetfile.mjs $id >> tmp/log/full_$id.txt 2>&1; echo "$id $(grep -E 'FAILED|full: body' tmp/log/full_$id.txt | tail -1 | cut -c1-150)"; }
n=0; for id in "$@"; do one $id & n=$((n+1)); if [ $n -ge 4 ]; then wait -n; n=$((n-1)); fi; done; wait
