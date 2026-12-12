import collections
import json
from pathlib import Path
import statistics
import sys

samples = collections.defaultdict(list)
for line in Path(sys.argv[1]).read_text().splitlines():
    row = json.loads(line)
    if not row['warmup']:
        samples[row['key'], row['indexed'], row['arm']].append(row)
assert set(k[0] for k in samples) == {'office','year','report','basic','date','faculty','snapshot'}
print('| Query | With test index | Arm | Runs | Rows | Median logical reads | Median client ms |')
print('|---|---:|---:|---:|---:|---:|---:|')
for (key, indexed, arm), rows in sorted(samples.items()):
    assert len(rows) == 6
    reads = statistics.median(x['reads'] for x in rows)
    wall = statistics.median(x['wall'] for x in rows)
    print(f"| {key} | {indexed} | {arm} | {len(rows)} | {rows[0]['rows']} | {reads:,.0f} | {wall:.1f} |")
