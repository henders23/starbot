curl -sSf -o ~/conv/in/$1.glb "$2" && ls -la ~/conv/in/$1.glb && cd ~/conv && node dump.mjs $1 | grep -v "^node"
node ax.mjs $1 && node shot.mjs "n=$1" "n=$1&m=c"
