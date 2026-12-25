#!/bin/bash
S=/tmp/kleos; cd /home/user/troy; rm -rf $S/live/src $S/live/tools; mkdir -p $S/live; cp -r src tools *.html package.json tsconfig.json vite.config.* $S/live/ 2>/dev/null; rsync -a --delete public/ $S/live/public/ 2>/dev/null || { rm -rf $S/live/public; cp -r public $S/live/; }; [ -e $S/live/node_modules ] || ln -s /home/user/troy/node_modules $S/live/node_modules
curl -s -o /dev/null http://127.0.0.1:5182/ || { cd $S/live && (nohup npx vite --port 5182 --strictPort > $S/vlive.log 2>&1 &); sleep 4; }; curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5182/
