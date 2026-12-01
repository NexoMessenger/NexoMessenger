#!/usr/bin/env python3
"""Package the resourcepack without altering any other project or world."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
root=Path(__file__).resolve().parents[1]
pack=root/'resourcepack'
out=root/'experimental'/'passexpress-prototype-0.4.zip'
out.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for path in sorted(p for p in pack.rglob('*') if p.is_file()):
  info=ZipInfo(path.relative_to(pack).as_posix(),(2020,1,1,0,0,0))
  info.compress_type=ZIP_DEFLATED;info.external_attr=0o644<<16
  z.writestr(info,path.read_bytes(),compresslevel=9)
print(out)
