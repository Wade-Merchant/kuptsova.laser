"""Public review markup only. No account data, cookies, or private map endpoints."""
from datetime import date
import json
import re
import urllib.error
import urllib.request
from urllib.parse import urlparse, parse_qs
from lxml import html

PAGES = [
    ('https://yandex.ru/maps/org/168527026810/reviews/', ('yandex.ru','yandex.com'), '168527026810'),
    ('https://2gis.ru/spb/firm/70000001053630939/tab/reviews', ('2gis.ru',), '70000001053630939'),
    ('https://vk.ru/reviews-195706972', ('vk.ru','vk.com','m.vk.ru','m.vk.com'), 'reviews-195706972'),
]
LABELS = ['Yandex','2GIS','VK','Google']

def norm(text):
    return ''.join(text.casefold().split())

def widget_entries(doc):
    months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
    for el in doc.xpath('//*[@class="comment"]'):
        text = el.xpath('.//*[@class="comment__text"]')
        stamp = el.xpath('.//*[@class="comment__date"]/text()')
        if not text or not stamp:
            continue
        parts = stamp[0].strip().split()
        if len(parts)==3 and parts[1] in months and parts[0].isdigit() and parts[2].isdigit():
            yield f'{parts[2]}-{months.index(parts[1])+1:02d}-{int(parts[0]):02d}',text[0].text_content()

def extract(data):
    doc = html.fromstring(data, parser=html.HTMLParser(encoding='utf-8',no_network=True))
    yield from widget_entries(doc)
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

class RedirectError(Exception):
    pass

def validate_uri(i, uri, domains, org):
    host = uri.hostname or 'unknown'
    if 'captcha' in host:
        raise RedirectError('captcha')
    if uri.scheme!='https' or host not in domains:
        raise RedirectError('untrusted_redirect')
    if 'captcha' in uri.path:
        raise RedirectError('captcha')
    if i != 2:
        if org not in uri.path.split('/'):
            raise RedirectError('different_org')
        return
    query = parse_qs(uri.query)
    path = uri.path.rstrip('/')
    if path == '/' + org:
        return
    if path in ('/login','/auth') or 'to' in query or 'return_to' in query:
        raise RedirectError('login_redirect')
    if path == '/reviews' and (query.get('owner_id') == ['-195706972'] or query.get('group_id') == ['195706972']):
        return
    if path in ('/club195706972','/kuptsova.laser'):
        raise RedirectError('community_without_reviews')
    if not path or path in ('/feed','/join'):
        raise RedirectError('landing_page')
    raise RedirectError('different_page')

def read(i, widget=False):
    url, domains, org = PAGES[i]
    if widget:
        url = 'https://yandex.ru/maps-reviews-widget/168527026810?comments'
    req = urllib.request.Request(url,headers={'Accept-Language':'ru-RU,ru;q=0.9'})
    with urllib.request.urlopen(req,timeout=25) as response:
        uri = urlparse(response.url)
        validate_uri(i,uri,domains,org)
        data = response.read(5000000)
    entries = parse(data)
    if i==2 and not entries:
        doc=html.fromstring(data,parser=html.HTMLParser(encoding='utf-8',no_network=True))
        if doc.xpath('//input[@type="password"]'):
            raise RedirectError('login')
        if doc.xpath('//*[contains(@class,"captcha")]'):
            raise RedirectError('captcha')
        print('VK review-related classes:',sorted({c for v in doc.xpath('//@class') for c in v.split() if 'review' in c.lower() and re.fullmatch('[a-zA-Z_-]{1,60}',c)})[:25])
    return entries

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
        except RedirectError as error:
            status = {'state':str(error)}
        except urllib.error.HTTPError as error:
            status = {'state':'http_'+str(error.code)}
        except Exception as error:
            status = {'state':type(error).__name__}
        if i==0 and status['state']!='direct':
            try:
                small = merge(rows,0,read(0,widget=True))
                if small['state']=='direct':
                    small['state']='direct_widget'
                    small['full_page']=status['state']
                    status=small
                else:
                    status['widget']=small['state']
            except Exception as exc:
                status['widget']=type(exc).__name__
        report[LABELS[i]] = status
        print(LABELS[i],status)
    return report
