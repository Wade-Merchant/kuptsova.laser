"""Public review markup only. No account data, cookies, or private map endpoints."""
from datetime import date
import json
import re
import urllib.error
import urllib.request
from urllib.parse import urlparse
from lxml import html

PAGES = [
    ('https://yandex.ru/maps/org/168527026810/reviews/', ('yandex.ru','yandex.com'), '168527026810'),
    ('https://2gis.ru/spb/firm/70000001053630939/tab/reviews', ('2gis.ru',), '70000001053630939'),
    ('https://vk.ru/reviews-195706972', ('vk.ru','vk.com'), 'reviews-195706972'),
]
LABELS = ['Yandex','2GIS','VK','Google']

def norm(text):
    return ''.join(text.casefold().split())

def extract(data):
    doc = html.fromstring(data, parser=html.HTMLParser(encoding='utf-8',no_network=True))
    for node in doc.xpath('//*[@itemtype="http://schema.org/Review" or @itemtype="https://schema.org/Review" or @itemprop="review"]'):
        body = node.xpath('.//*[@itemprop="reviewBody"]')
        dates = node.xpath('.//*[@itemprop="datePublished"]/@content|.//time[@datetime]/@datetime')
        if body and dates:
            yield dates[0], body[0].text_content()
    for block in doc.xpath('//script[@type="application/ld+json"]/text()'):
        try:
            values = [json.loads(block)]
        except ValueError:
            continue
        while values:
            obj = values.pop()
            if isinstance(obj, list):
                values.extend(obj)
            elif isinstance(obj, dict):
                if obj.get('@type')=='Review':
                    yield obj.get('datePublished'), obj.get('reviewBody')
                values.extend(obj.values())

def parse(data):
    result = {}
    for stamp, raw in extract(data):
        if not isinstance(stamp,str) or not isinstance(raw,str) or not raw.strip():
            continue
        try:
            day = date.fromisoformat(stamp[:10])
        except ValueError:
            continue
        if day <= date.today():
            result[norm(raw)] = [day.isoformat(),raw.strip()]
    return list(result.values())

def read(i):
    url, domains, org = PAGES[i]
    req = urllib.request.Request(url,headers={'Accept-Language':'ru-RU,ru;q=0.9'})
    with urllib.request.urlopen(req,timeout=25) as response:
        uri = urlparse(response.url)
        if uri.scheme!='https' or uri.hostname not in domains or org not in uri.path:
            raise ValueError('unexpected redirect')
        data = response.read(5000000)
    return parse(data)

def merge(rows, i, entries):
    known = {norm(t) for s,d,t in rows if s==i and t}
    last = max(d for s,d,t in rows if s==i and t)
    matches = sum(norm(t) in known for d,t in entries)
    if not matches:
        return {'state':'no_overlap' if entries else 'no_markup','parsed':len(entries)}
    added = held = 0
    for d,t in entries:
        key = norm(t)
        if key in known:
            continue
        if d<last or len(t)>4000 or re.search(r'https?://|@|(?:\d[\s\-()]*){10}|[<>]',t,re.I):
            held+=1
            continue
        rows.append([i,d,t])
        known.add(key)
        added+=1
    return dict(state='direct',parsed=len(entries),matched=matches,added=added,held=held)

def refresh(rows):
    report = {}
    for i in range(len(PAGES)):
        try:
            status = merge(rows,i,read(i))
        except urllib.error.HTTPError as error:
            status = {'state':'http_'+str(error.code)}
        except Exception as error:
            status = {'state':type(error).__name__}
        report[LABELS[i]] = status
        print(LABELS[i],status)
    return report
