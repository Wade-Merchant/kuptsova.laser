"""Refresh the public, anonymous review snapshot. Never publish partial downloads."""
import os
import direct
import datetime as dt
import json
import re
import urllib.request
from pathlib import Path

BASE = 'https://app.reviewlab.ru/api/v1/widgets/widget/6b0de576c43783baf75fcbb1'
SOURCES = ['yaSprav', 'doubleGis', 'vkontakte', 'googleMap']
TARGET = Path('reviews.json')

def get(path):
    with urllib.request.urlopen(BASE + path, timeout=30) as response:
        return json.load(response)

from functools import lru_cache

@lru_cache(maxsize=1)
def counts_for_run():
    return get('/remote')['reviewAmount']

def collect(requested,read=get):
    counts = counts_for_run()
    result = []
    seen = set()
    for i, source in enumerate(SOURCES):
        if i != requested: continue
        total = counts[source]
        actual = 0
        for offset in range(0, total, 28):
            batch = read(f'/reviews/remote?skip={offset}&limit=28&type={source}')
            for row in batch:
                if row['type'] != source or row['isHidden'] or row['_id'] in seen:
                    raise ValueError(f'Check visibility and duplicates for {source}')
                seen.add(row['_id'])
                date = dt.date.fromisoformat(row['date'][:10]).isoformat()
                text = row['message'].strip()
                if len(text)>4000 or re.search(r'https?://|@|(?:\d[\s\-()]*){10}',text,re.I):
                    raise ValueError(f'Manual check needed for {source} {date}')
                result.append([i, date, text])
                actual += 1
        print(source, actual, 'of', total)
        if actual != total and not (source == 'doubleGis' and actual == total - 1):
            raise ValueError(f'Unexpected missing records for {source}')
    return sorted(result, key=lambda x:x[1], reverse=True)

def save(rows):
    if TARGET.exists():
        old = json.loads(TARGET.read_text())
        for i in range(len(SOURCES)):
            before = {(d,t) for s,d,t in old if s==i and t}
            after = {(d,t) for s,d,t in rows if s==i and t}
            if not before <= after:
                raise ValueError(f'Removal or edit in {SOURCES[i]} needs review')
    if not any(r[2] for r in rows):
        raise ValueError('Empty feed')
    TARGET.write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False) for r in rows)+'\n]\n')
    print('With text:',sum(bool(r[2]) for r in rows))

def update():
    rows = json.loads(TARGET.read_text())
    report = direct.refresh(rows)
    report['Google'] = {'state':os.getenv('GBP_STATUS','oauth_not_configured')}
    for i, label in enumerate(direct.LABELS):
        status = report[label]
        if os.getenv('DIRECT_ONLY','false').lower() == 'true':
            print('Direct source',label,status)
            continue
        if status['state']=='direct':
            continue
        try:
            backup = collect(i)
            status['fallback'] = direct.merge(rows,i,[(d,t) for _,d,t in backup if t])['state']=='direct'
        except Exception as error:
            status['fallback'] = False
            print(label,'backup unavailable',type(error).__name__)
        print('::warning::',label,status)
    save(sorted(rows,key=lambda x:x[1],reverse=True))
    Path('review-sources.json').write_text(json.dumps(report,indent=2)+'\n')
    if any(v.get('fallback') is False for v in report.values()):
        print('::warning::At least one source is stale. Last snapshot retained.')

if __name__ == '__main__':
    update()
