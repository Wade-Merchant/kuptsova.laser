"""Refresh the public, anonymous review snapshot. Never publish partial downloads."""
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

def collect(read=get):
    counts = read('/remote')['reviewAmount']
    result = []
    seen = set()
    for i, source in enumerate(SOURCES):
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

if __name__ == '__main__':
    save(collect())
