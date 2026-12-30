#!/bin/sh
# Shrinks each person for the web. Run from the folder that holds work/<person>/. Needs @gltf-transform/cli.
OUT=$1; GT=${GT:-gltf-transform}
for p in ${PEOPLE:-guide weaver smith elder child}; do for k in raw lod; do
  [ -f work/$p/$k.glb ] || continue
  if [ $k = raw ]; then S=1024; N=$p; else S=256; N=$p-far; fi
  $GT dedup work/$p/$k.glb /tmp/a.glb >/dev/null && $GT prune /tmp/a.glb /tmp/b.glb --keep-attributes true >/dev/null && $GT resize /tmp/b.glb /tmp/c.glb --width $S --height $S >/dev/null && $GT webp /tmp/c.glb /tmp/d.glb --quality 82 >/dev/null && $GT quantize /tmp/d.glb /tmp/e.glb >/dev/null && gzip -9nc /tmp/e.glb > $OUT/$N.glb.gz && ls -l $OUT/$N.glb.gz | awk '{print $5,$9}'
done; done
